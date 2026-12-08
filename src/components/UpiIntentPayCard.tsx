import React, { useEffect, useRef, useState } from 'react';
import {
  IonBadge,
  IonButton,
  IonCard,
  IonCardContent,
  IonIcon,
  IonSpinner,
  IonText,
  useIonToast,
} from '@ionic/react';
import {
  alertCircleOutline,
  checkmarkCircleOutline,
  phonePortraitOutline,
  refreshOutline,
  timeOutline,
} from 'ionicons/icons';
import { tenantUpiService } from '../services';

interface UpiIntentPayCardProps {
  selectedRecordId: string;
  payableAmount: number;
  rentMonthLabel?: string;
  planType?: 'monthly' | 'quarterly' | 'yearly';
  disabled?: boolean;
}

interface UpiIntentPayment {
  id: string;
  transactionReference: string;
  amount: number;
  currency: string;
  rentPeriod: string;
  planType: string;
  ownerUpiIdSnapshot: string;
  ownerUpiNameSnapshot: string;
  upiIntentUri: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'EXPIRED';
  createdAt?: string;
  verifiedAt?: string;
}

export const UpiIntentPayCard: React.FC<UpiIntentPayCardProps> = ({
  selectedRecordId,
  payableAmount,
  rentMonthLabel,
  planType = 'monthly',
  disabled = false,
}) => {
  const [presentToast] = useIonToast();
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [activeIntent, setActiveIntent] = useState<UpiIntentPayment | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verificationMsg, setVerificationMsg] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  // Load any existing PENDING / PAID UPI intent for the selected booking/rent record
  useEffect(() => {
    let mounted = true;
    if (!selectedRecordId) {
      setActiveIntent(null);
      return;
    }
    tenantUpiService
      .getUpiIntents({ bookingId: selectedRecordId })
      .then((list) => {
        if (!mounted || !Array.isArray(list)) return;
        const latest = list.find((p: any) => p.status === 'PENDING' || p.status === 'PAID');
        setActiveIntent(latest || null);
        setErrorMsg(null);
        setVerificationMsg(null);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [selectedRecordId]);

  const launchUpiIntentUri = (uri: string) => {
    try {
      const anchor = document.createElement('a');
      anchor.href = uri;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } catch {
      window.location.href = uri;
    }
  };

  const handlePayRentViaUpi = async () => {
    if (submitLockRef.current || loading || disabled) return;
    if (!selectedRecordId) {
      setErrorMsg('Please select a rent billing cycle first.');
      return;
    }

    submitLockRef.current = true;
    setLoading(true);
    setErrorMsg(null);
    setVerificationMsg(null);

    try {
      const res = await tenantUpiService.createUpiIntent({
        bookingId: selectedRecordId,
      });

      const payment: UpiIntentPayment = res.payment;
      setActiveIntent(payment);

      // Listen safely for return from UPI app (cancellation or completion never auto-marks PAID)
      let settledUi = false;
      const cleanupReturnWatchers = () => {
        if (settledUi) return;
        settledUi = true;
        document.removeEventListener('visibilitychange', onReturn);
        window.removeEventListener('focus', onFocus);
        setLoading(false);
        submitLockRef.current = false;
      };
      const onReturn = () => {
        if (document.visibilityState === 'visible') {
          cleanupReturnWatchers();
        }
      };
      const onFocus = () => cleanupReturnWatchers();

      document.addEventListener('visibilitychange', onReturn);
      window.addEventListener('focus', onFocus);
      setTimeout(cleanupReturnWatchers, 2000);

      launchUpiIntentUri(payment.upiIntentUri);

      presentToast({
        message: `UPI request created (Ref: ${payment.transactionReference}). Complete payment in your UPI app.`,
        duration: 3000,
        color: 'primary',
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.error ||
        err?.message ||
        'Unable to create UPI Intent payment request.';
      setErrorMsg(msg);
      presentToast({ message: msg, duration: 3500, color: 'danger' });
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  const handleCheckVerificationStatus = async () => {
    if (!activeIntent?.transactionReference || checkingStatus) return;
    setCheckingStatus(true);
    setVerificationMsg(null);
    try {
      const res = await tenantUpiService.verifyUpiStatus({
        transactionReference: activeIntent.transactionReference,
      });
      if (res?.payment) {
        setActiveIntent((prev) => (prev ? { ...prev, ...res.payment, status: res.status } : res.payment));
      }
      setVerificationMsg(
        res?.message ||
          (res?.status === 'PAID'
            ? 'Payment confirmed by bank verification.'
            : 'Payment remains PENDING awaiting acquiring-bank verification.')
      );
    } catch (err: any) {
      setVerificationMsg(err?.response?.data?.error || 'Could not check status.');
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <IonCard
      style={{
        margin: '0 0 16px 0',
        background: 'linear-gradient(135deg, #f3faf9 0%, #ffffff 100%)',
        border: '1.5px solid #326d75',
        boxShadow: '0 4px 14px rgba(50, 109, 117, 0.10)',
      }}
    >
      <IonCardContent style={{ padding: '16px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <IonIcon icon={phonePortraitOutline} style={{ fontSize: '22px', color: '#326d75' }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '15px', color: '#1b3b40' }}>
                Pay via UPI App (UPI Intent)
              </div>
              <div style={{ fontSize: '12px', color: '#5c6e70' }}>
                Opens GPay, PhonePe, Paytm or BHIM directly to PG Owner&apos;s UPI
              </div>
            </div>
          </div>
          <IonBadge color={activeIntent?.status === 'PAID' ? 'success' : 'warning'}>
            {activeIntent?.status || 'UPI'}
          </IonBadge>
        </div>

        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2ecee',
            borderRadius: '8px',
            padding: '10px 12px',
            marginBottom: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', color: '#6b7280' }}>
              {rentMonthLabel ? `Period: ${rentMonthLabel} • ` : ''}
              Plan: {planType.toUpperCase()}
            </div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#1b3b40' }}>
              ₹{Number(payableAmount || 0).toLocaleString('en-IN')}
            </div>
          </div>
          <div style={{ fontSize: '11px', color: '#4b5563', textAlign: 'right' }}>
            Direct UPI Transfer
          </div>
        </div>

        {errorMsg && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#991b1b',
              borderRadius: '8px',
              padding: '10px 12px',
              marginBottom: '12px',
              fontSize: '13px',
            }}
          >
            <IonIcon icon={alertCircleOutline} style={{ fontSize: '18px', flexShrink: 0, marginTop: '1px' }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {activeIntent && (
          <div
            style={{
              background: activeIntent.status === 'PAID' ? '#ecfdf5' : '#fffbeb',
              border: activeIntent.status === 'PAID' ? '1px solid #a7f3d0' : '1px solid #fde68a',
              color: activeIntent.status === 'PAID' ? '#065f46' : '#92400e',
              borderRadius: '10px',
              padding: '12px',
              marginBottom: '12px',
              fontSize: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px' }}>
                <IonIcon icon={activeIntent.status === 'PAID' ? checkmarkCircleOutline : timeOutline} />
                Status: {activeIntent.status}
              </strong>
              <span style={{ fontFamily: 'monospace', fontSize: '11px' }}>
                Ref: {activeIntent.transactionReference}
              </span>
            </div>
            <div>
              Payee UPI ID: <strong>{activeIntent.ownerUpiIdSnapshot}</strong> ({activeIntent.ownerUpiNameSnapshot})
            </div>
            {activeIntent.status === 'PENDING' && (
              <div style={{ marginTop: '6px', lineHeight: '1.4' }}>
                Returning from your UPI app does not automatically confirm payment. Payment remains{' '}
                <strong>PENDING</strong> until verified by bank reconciliation or PG owner review (you can also upload your UTR &amp; screenshot below).
              </div>
            )}
            {verificationMsg && (
              <div style={{ marginTop: '6px', fontWeight: 700 }}>{verificationMsg}</div>
            )}
            {activeIntent.status === 'PENDING' && (
              <div style={{ marginTop: '8px' }}>
                <IonButton
                  size="small"
                  fill="outline"
                  color="medium"
                  disabled={checkingStatus}
                  onClick={handleCheckVerificationStatus}
                >
                  <IonIcon icon={refreshOutline} slot="start" />
                  {checkingStatus ? 'Checking...' : 'Check Bank Status'}
                </IonButton>
              </div>
            )}
          </div>
        )}

        <IonButton
          expand="block"
          disabled={
            disabled ||
            loading ||
            !selectedRecordId ||
            payableAmount <= 0 ||
            activeIntent?.status === 'PAID'
          }
          onClick={handlePayRentViaUpi}
          style={{
            '--background': '#326d75',
            '--background-activated': '#265359',
            fontWeight: 700,
            height: '44px',
          }}
        >
          {loading ? (
            <>
              <IonSpinner name="crescent" style={{ marginRight: '8px' }} />
              Opening UPI App...
            </>
          ) : activeIntent?.status === 'PENDING' ? (
            `Re-open UPI App (Pay ₹${Number(payableAmount || 0).toLocaleString('en-IN')})`
          ) : (
            `Pay Rent ₹${Number(payableAmount || 0).toLocaleString('en-IN')}`
          )}
        </IonButton>

        <IonText color="medium" style={{ display: 'block', textAlign: 'center', fontSize: '11px', marginTop: '8px' }}>
          Select any installed UPI app on Android. Submit UTR / screenshot below if manual proof is needed.
        </IonText>
      </IonCardContent>
    </IonCard>
  );
};
