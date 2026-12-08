import React, { useRef, useState } from 'react';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonIcon,
  IonSpinner,
  IonText,
  useIonRouter,
  useIonToast,
} from '@ionic/react';
import {
  alertCircleOutline,
  checkmarkCircleOutline,
  lockClosedOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { paymentService } from '../services';
import { loadRazorpayCheckoutScript } from '../utils/razorpay';

interface RazorpayCheckoutCardProps {
  selectedRecordId: string;
  selectedPlanType: 'monthly' | 'quarterly' | 'yearly';
  payableAmount: number;
  rentMonthLabel?: string;
  disabled?: boolean;
  onPaymentSuccess?: () => void;
}

const PURPOSE_MAP: Record<
  'monthly' | 'quarterly' | 'yearly',
  'MONTHLY_RENT' | 'QUARTERLY_RENT' | 'YEARLY_RENT'
> = {
  monthly: 'MONTHLY_RENT',
  quarterly: 'QUARTERLY_RENT',
  yearly: 'YEARLY_RENT',
};

export const RazorpayCheckoutCard: React.FC<RazorpayCheckoutCardProps> = ({
  selectedRecordId,
  selectedPlanType,
  payableAmount,
  rentMonthLabel,
  disabled = false,
  onPaymentSuccess,
}) => {
  const [presentToast] = useIonToast();
  const router = useIonRouter();
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successReceipt, setSuccessReceipt] = useState<{
    receiptNumber?: string;
    paymentId: string;
    amount: number;
  } | null>(null);

  // Strict ref guard to prevent duplicate rapid submissions before React state re-renders
  const submissionLockRef = useRef(false);

  const handlePayNow = async () => {
    if (submissionLockRef.current || loading || verifying || disabled) return;
    if (!selectedRecordId) {
      setErrorMsg('Please select a rent billing cycle first.');
      return;
    }

    submissionLockRef.current = true;
    setLoading(true);
    setErrorMsg(null);
    setSuccessReceipt(null);

    let activeOrderId = '';

    try {
      const sdkLoaded = await loadRazorpayCheckoutScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error(
          'Unable to load Razorpay Checkout. Please check your internet connection and try again.'
        );
      }

      const orderResp = await paymentService.createRazorpayOrder({
        rentRecordId: selectedRecordId,
        planType: selectedPlanType,
        paymentPurpose: PURPOSE_MAP[selectedPlanType],
      });

      activeOrderId = orderResp.orderId;

      const options = {
        key: orderResp.keyId,
        amount: orderResp.amount,
        currency: orderResp.currency || 'INR',
        name: orderResp.propertyName || 'HostTech PG',
        description: orderResp.description || `${selectedPlanType.toUpperCase()} Rent Payment`,
        order_id: orderResp.orderId,
        prefill: {
          name: orderResp.prefill?.name || '',
          email: orderResp.prefill?.email || '',
          contact: orderResp.prefill?.contact || '',
        },
        notes: {
          receipt: orderResp.receipt || '',
          planType: selectedPlanType,
        },
        theme: {
          color: '#326d75',
        },
        modal: {
          backdropclose: false,
          escape: true,
          ondismiss: async () => {
            submissionLockRef.current = false;
            setLoading(false);
            setErrorMsg('Payment checkout was cancelled. You can retry whenever you are ready.');
            presentToast({
              message: 'Payment cancelled.',
              duration: 2500,
              color: 'warning',
            });
            if (activeOrderId) {
              paymentService
                .cancelRazorpayOrder({
                  razorpay_order_id: activeOrderId,
                  code: 'CHECKOUT_DISMISSED',
                  reason: 'Resident closed Razorpay Checkout without completing payment.',
                })
                .catch(() => {});
            }
          },
        },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          setVerifying(true);
          setErrorMsg(null);
          try {
            const verifyResp = await paymentService.verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            setSuccessReceipt({
              receiptNumber: verifyResp.receipt?.receiptNumber,
              paymentId: response.razorpay_payment_id,
              amount: orderResp.amountInRupees || payableAmount,
            });

            presentToast({
              message: verifyResp.receipt?.receiptNumber
                ? `Payment confirmed! Receipt ${verifyResp.receipt.receiptNumber} issued.`
                : 'Online payment verified & settled successfully!',
              duration: 3500,
              color: 'success',
            });

            if (onPaymentSuccess) {
              onPaymentSuccess();
            } else {
              setTimeout(() => {
                router.push('/resident/history', 'root');
              }, 1400);
            }
          } catch (verifyErr: any) {
            const msg =
              verifyErr?.response?.data?.error ||
              verifyErr?.message ||
              'Payment signature verification failed. Please contact support if amount was debited.';
            setErrorMsg(msg);
            presentToast({ message: msg, duration: 4000, color: 'danger' });
          } finally {
            setVerifying(false);
            setLoading(false);
            submissionLockRef.current = false;
          }
        },
      };

      const rzpInstance = new window.Razorpay(options);

      rzpInstance.on('payment.failed', async (failResp: any) => {
        const failDesc =
          failResp?.error?.description ||
          failResp?.error?.reason ||
          'Payment failed at the bank/UPI gateway.';
        const failCode = failResp?.error?.code || 'PAYMENT_FAILED';
        const failPaymentId = failResp?.error?.metadata?.payment_id;

        setErrorMsg(`Payment Failed: ${failDesc}`);
        presentToast({ message: `Payment failed: ${failDesc}`, duration: 4000, color: 'danger' });

        if (activeOrderId) {
          paymentService
            .cancelRazorpayOrder({
              razorpay_order_id: activeOrderId,
              razorpay_payment_id: failPaymentId,
              code: failCode,
              reason: failDesc,
            })
            .catch(() => {});
        }

        setLoading(false);
        setVerifying(false);
        submissionLockRef.current = false;
      });

      rzpInstance.open();
    } catch (err: any) {
      const msg =
        err?.response?.data?.error ||
        err?.message ||
        'Could not initiate Razorpay Checkout. Please try again.';
      setErrorMsg(msg);
      presentToast({ message: msg, duration: 3500, color: 'danger' });
      setLoading(false);
      submissionLockRef.current = false;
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
            <IonIcon icon={shieldCheckmarkOutline} style={{ fontSize: '22px', color: '#326d75' }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '15px', color: '#1b3b40' }}>
                Instant Online Payment
              </div>
              <div style={{ fontSize: '12px', color: '#5c6e70' }}>
                UPI, Cards, NetBanking &amp; Wallets via Razorpay
              </div>
            </div>
          </div>
          <div
            style={{
              background: '#e3f1f3',
              color: '#25555c',
              padding: '4px 10px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 700,
            }}
          >
            Auto-Receipt
          </div>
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
              {rentMonthLabel ? `Cycle: ${rentMonthLabel} • ` : ''}
              Plan: {selectedPlanType.toUpperCase()}
            </div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#1b3b40' }}>
              ₹{Number(payableAmount || 0).toLocaleString('en-IN')}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#4b5563' }}>
            <IonIcon icon={lockClosedOutline} />
            <span>256-bit Secured</span>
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

        {successReceipt && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#065f46',
              borderRadius: '8px',
              padding: '10px 12px',
              marginBottom: '12px',
              fontSize: '13px',
            }}
          >
            <IonIcon icon={checkmarkCircleOutline} style={{ fontSize: '18px', flexShrink: 0, marginTop: '1px' }} />
            <div>
              <strong>Payment Confirmed!</strong>{' '}
              {successReceipt.receiptNumber ? `Receipt: ${successReceipt.receiptNumber}` : ''} (ID:{' '}
              {successReceipt.paymentId})
            </div>
          </div>
        )}

        <IonButton
          expand="block"
          disabled={disabled || loading || verifying || !selectedRecordId || payableAmount <= 0}
          onClick={handlePayNow}
          style={{
            '--background': '#326d75',
            '--background-activated': '#265359',
            fontWeight: 700,
            height: '44px',
          }}
        >
          {verifying ? (
            <>
              <IonSpinner name="crescent" style={{ marginRight: '8px' }} />
              Verifying Payment...
            </>
          ) : loading ? (
            <>
              <IonSpinner name="crescent" style={{ marginRight: '8px' }} />
              Opening Razorpay...
            </>
          ) : (
            `Pay Now ₹${Number(payableAmount || 0).toLocaleString('en-IN')}`
          )}
        </IonButton>

        <IonText color="medium" style={{ display: 'block', textAlign: 'center', fontSize: '11px', marginTop: '8px' }}>
          Instant confirmation &amp; downloadable PDF receipt. Or pay manually via UPI/Bank below.
        </IonText>
      </IonCardContent>
    </IonCard>
  );
};
