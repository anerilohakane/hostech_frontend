import React, { useEffect, useState } from 'react';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardContent,
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
  IonIcon,
  IonSelect,
  IonSelectOption,
  IonToast,
  IonLoading,
  IonButtons,
  IonBackButton,
} from '@ionic/react';
import {
  cloudUploadOutline,
  checkmarkCircleOutline,
  cardOutline,
  qrCodeOutline,
  flashOutline,
  eyeOutline,
  calendarOutline,
  pricetagOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { rentService, paymentService, settingsService } from '../../services';
import { useHistory, useLocation } from 'react-router-dom';

interface PaymentPlanOption {
  planType: 'monthly' | 'quarterly' | 'yearly';
  durationMonths: number;
  monthlyRent: number;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  electricityAmount: number;
  totalPayable: number;
  periodStart: string;
  periodEnd: string;
  label: string;
  isRecommended?: boolean;
}

const ResidentPay: React.FC = () => {
  const [rentRecords, setRentRecords] = useState<any[]>([]);
  const [selectedRecordId, setSelectedRecordId] = useState<string>('');
  const [plans, setPlans] = useState<PaymentPlanOption[]>([]);
  const [selectedPlanType, setSelectedPlanType] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [amount, setAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Bank Transfer'>('UPI');
  const [transactionId, setTransactionId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const history = useHistory();
  const location = useLocation();

  const fetchPlans = async (recordId?: string, preserveSelection = false) => {
    try {
      const planRes = await paymentService.getPaymentPlans({ rentRecordId: recordId });
      if (planRes?.plans) {
        setPlans(planRes.plans);
        const preferredType = preserveSelection
          ? selectedPlanType
          : (planRes.resident?.currentPaymentPlan || selectedPlanType);
        setSelectedPlanType(preferredType);
        const chosen = planRes.plans.find((p: PaymentPlanOption) => p.planType === preferredType) || planRes.plans[0];
        if (chosen) {
          setAmount(chosen.totalPayable);
        }
      }
    } catch (err) {
      console.error('[FetchPlans Error]:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [records, sets] = await Promise.all([
          rentService.getRentRecords(),
          settingsService.getSettings(),
        ]);
        setRentRecords(records);
        setSettings(sets);

        // Preselect from URL param or first unpaid
        const params = new URLSearchParams(location.search);
        const rentIdFromUrl = params.get('rentId');

        let targetId = '';
        if (rentIdFromUrl && records.some((r: any) => r._id === rentIdFromUrl)) {
          targetId = rentIdFromUrl;
        } else if (records.length > 0) {
          const unpaid = records.find((r: any) => r.status !== 'Paid');
          const target = unpaid || records[0];
          targetId = target._id;
        }

        if (targetId) {
          setSelectedRecordId(targetId);
          await fetchPlans(targetId);
        }
      } catch (err) {
        console.error(err);
      }
    };
    init();
  }, [location.search]);

  const handleRecordChange = async (recId: string) => {
    setSelectedRecordId(recId);
    await fetchPlans(recId, true);
  };

  const handlePlanSelect = (plan: PaymentPlanOption) => {
    setSelectedPlanType(plan.planType);
    setAmount(plan.totalPayable);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setScreenshotFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecordId) {
      setToastMessage('Please select a rent record.');
      return;
    }
    if (amount <= 0) {
      setToastMessage('Payment amount must be greater than zero.');
      return;
    }
    const cleanTxn = transactionId.trim();
    if (!cleanTxn || cleanTxn.length < 6) {
      setToastMessage('Transaction ID / UTR must be at least 6 characters.');
      return;
    }
    if (!screenshotFile) {
      setToastMessage('Payment screenshot proof is mandatory. Please attach your payment screenshot.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('rentRecordId', selectedRecordId);
      formData.append('amount', String(amount));
      formData.append('planType', selectedPlanType);
      formData.append('paymentMethod', paymentMethod);
      formData.append('transactionId', transactionId.trim());
      formData.append('remarks', remarks);
      if (screenshotFile) {
        formData.append('screenshot', screenshotFile);
      }

      await paymentService.submitPayment(formData);
      setToastMessage('Payment proof submitted successfully! Verification pending by PG Admin.');
      setTimeout(() => {
        history.replace('/resident/history');
      }, 1500);
    } catch (err: any) {
      setToastMessage(err.response?.data?.error || 'Submission failed.');
    } finally {
      setLoading(false);
    }
  };

  const currentRec = rentRecords.find((r) => r._id === selectedRecordId);
  const activePlan = plans.find((p) => p.planType === selectedPlanType) || plans[0];

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/resident/dashboard" />
          </IonButtons>
          <IonTitle>Submit Rent Payment</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">
        {/* Step 1: Select Payment Plan (Monthly, Quarterly, Yearly) */}
        <div style={{ marginBottom: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px', color: '#64748b' }}>
              STEP 1: CHOOSE PAYMENT PLAN
            </span>
            <span style={{ fontSize: '11px', color: '#0f766e', fontWeight: 700 }}>
              Dynamic Room Rent Calculation
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px' }}>
            {plans.map((plan) => {
              const isSelected = selectedPlanType === plan.planType;
              return (
                <div
                  key={plan.planType}
                  onClick={() => handlePlanSelect(plan)}
                  style={{
                    border: isSelected ? '2px solid var(--ht-primary, #326d75)' : '1px solid #e2e8f0',
                    background: isSelected ? '#f0fdfa' : '#ffffff',
                    borderRadius: '14px',
                    padding: '14px',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'all 0.2s ease',
                    boxShadow: isSelected ? '0 4px 14px rgba(50, 109, 117, 0.12)' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="radio"
                        name="paymentPlan"
                        checked={isSelected}
                        onChange={() => handlePlanSelect(plan)}
                        style={{ accentColor: '#326d75', cursor: 'pointer', transform: 'scale(1.2)' }}
                      />
                      <div>
                        <strong style={{ fontSize: '15px', color: '#0f172a' }}>
                          {plan.planType === 'monthly'
                            ? 'Monthly Plan'
                            : plan.planType === 'quarterly'
                            ? 'Quarterly Plan'
                            : 'Yearly Plan'}
                        </strong>
                        <span style={{ display: 'block', fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                          Pay for {plan.durationMonths} {plan.durationMonths === 1 ? 'Month' : 'Months'} ({plan.periodStart} to {plan.periodEnd})
                        </span>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ fontSize: '16px', color: isSelected ? '#0f766e' : '#0f172a' }}>
                        ₹{plan.totalPayable.toLocaleString('en-IN')}
                      </strong>
                      <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
                        (₹{plan.monthlyRent.toLocaleString('en-IN')}/mo)
                      </span>
                    </div>
                  </div>

                  {/* Badges: Discount or Recommended */}
                  <div style={{ display: 'flex', gap: '6px', marginTop: '8px', paddingLeft: '26px' }}>
                    {plan.discountPercent > 0 && (
                      <span
                        style={{
                          background: '#dcfce7',
                          color: '#15803d',
                          fontSize: '10px',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: '6px',
                        }}
                      >
                        SAVE {plan.discountPercent}% (₹{plan.discountAmount.toLocaleString('en-IN')} OFF)
                      </span>
                    )}
                    {plan.isRecommended && (
                      <span
                        style={{
                          background: '#fef3c7',
                          color: '#92400e',
                          fontSize: '10px',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: '6px',
                        }}
                      >
                        MOST POPULAR
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 2: Payment Account Details & Dynamic UPI QR */}
        <IonCard style={{ margin: '0 0 16px 0', background: '#ffffff', border: '1px solid #ece8df' }}>
          <IonCardContent style={{ padding: '18px', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '8px' }}>
              <IonIcon icon={qrCodeOutline} style={{ color: 'var(--ht-primary, #326d75)', fontSize: '22px' }} />
              <strong style={{ color: 'var(--ht-text, #303b3c)', fontSize: '15px' }}>Instant UPI Payment</strong>
            </div>

            {/* Room Light Bill Breakdown Notice if applicable */}
            {currentRec?.electricityAmount > 0 && (
              <div
                style={{
                  background: '#fef3c7',
                  border: '1px solid #fde68a',
                  borderRadius: '12px',
                  padding: '12px',
                  margin: '10px 0',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#92400e', fontWeight: 800, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <IonIcon icon={flashOutline} /> Room Light Bill Included
                  </span>
                  <span style={{ color: '#b45309', fontWeight: 800, fontSize: '13px' }}>
                    +₹{currentRec.electricityAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: '#78350f', marginTop: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>
                    Monthly Rent: ₹{currentRec.rentAmount?.toLocaleString('en-IN')} | Room Share: ₹{currentRec.electricityAmount?.toLocaleString('en-IN')}
                  </span>
                  {currentRec.electricityBillUrl && (
                    <a
                      href={currentRec.electricityBillUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#2563eb', textDecoration: 'underline', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '2px' }}
                    >
                      <IonIcon icon={eyeOutline} /> View Copy
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Dynamic Generated UPI QR Code matching the selected plan amount */}
            {amount > 0 && (
              <div style={{ margin: '14px 0', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ background: '#ffffff', padding: '12px', borderRadius: '16px', display: 'inline-block', boxShadow: '0 4px 16px rgba(0,0,0,0.08)', border: '1px solid #e2e8f0' }}>
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                      `upi://pay?pa=${settings?.upiId || 'hosttech@okhdfcbank'}&pn=HostTech%20PG&am=${amount}&cu=INR&tn=Rent_${selectedPlanType}_${currentRec?.rentMonth || 'Payment'}`
                    )}`}
                    alt="Scan UPI QR"
                    style={{ width: '150px', height: '150px', display: 'block' }}
                  />
                </div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '8px' }}>
                  Scan with GPay, PhonePe, Paytm, or BHIM
                </div>

                {/* Direct Mobile UPI Intent Button */}
                <a
                  href={`upi://pay?pa=${settings?.upiId || 'hosttech@okhdfcbank'}&pn=HostTech%20PG&am=${amount}&cu=INR&tn=Rent_${selectedPlanType}_${currentRec?.rentMonth || 'Payment'}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    marginTop: '12px',
                    padding: '12px 20px',
                    background: 'var(--ht-primary, #326d75)',
                    color: '#ffffff',
                    WebkitTextFillColor: '#ffffff',
                    borderRadius: '12px',
                    fontWeight: 800,
                    fontSize: '13px',
                    textDecoration: 'none',
                    boxShadow: '0 4px 14px rgba(50, 109, 117, 0.25)',
                  }}
                >
                  <IonIcon icon={cardOutline} style={{ color: '#ffffff' }} />
                  <span style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}>Open in UPI App (Pay ₹{amount.toLocaleString('en-IN')})</span>
                </a>
              </div>
            )}

            <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '10px', border: '1px dashed #cbd5e1', fontSize: '14px', fontWeight: '800', color: 'var(--ht-primary, #326d75)', marginTop: '10px' }}>
              UPI ID: {settings?.upiId || 'hosttech@okhdfcbank'}
            </div>
            <div style={{ marginTop: '10px', fontSize: '12px', color: '#64748b' }}>
              Bank: <strong>{settings?.bankDetails?.bankName || 'HDFC Bank'}</strong> • A/C: <strong>{settings?.bankDetails?.accountNumber || '50200012345678'}</strong> (IFSC: {settings?.bankDetails?.ifscCode || 'HDFC0001234'})
            </div>
          </IonCardContent>
        </IonCard>

        {/* Submission Form */}
        <IonCard style={{ margin: 0, background: '#ffffff', border: '1px solid #ece8df' }}>
          <IonCardContent style={{ padding: '20px' }}>
            <form onSubmit={handleSubmit}>
              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '16px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>Starting Rent Month *</IonLabel>
                <IonSelect
                  value={selectedRecordId}
                  onIonChange={(e) => handleRecordChange(e.detail.value)}
                  placeholder={rentRecords.length === 0 ? "Loading pending rent..." : "Select month"}
                >
                  {rentRecords.length === 0 && (
                    <IonSelectOption value="" disabled>
                      No pending rent record found
                    </IonSelectOption>
                  )}
                  {rentRecords.map((r) => (
                    <IonSelectOption key={r._id} value={r._id}>
                      {r.rentMonth} (Due: ₹{r.outstandingAmount?.toLocaleString('en-IN')}) {r.status === 'Paid' ? '• [PAID]' : ''}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              </IonItem>

              {/* Dynamic Summary Breakdown of Chosen Plan */}
              {activePlan && (
                <div
                  style={{
                    background: '#f8fafc',
                    padding: '16px',
                    borderRadius: '16px',
                    marginBottom: '16px',
                    fontSize: '13px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ color: '#64748b', fontWeight: 600 }}>Selected Plan:</span>
                    <strong style={{ color: '#0f172a', fontSize: '14px', textTransform: 'capitalize' }}>
                      {activePlan.planType} ({activePlan.durationMonths} Months)
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ color: '#64748b', fontWeight: 600 }}>Covered Period:</span>
                    <strong style={{ color: '#334155', fontSize: '13px' }}>
                      {activePlan.periodStart} to {activePlan.periodEnd}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ color: '#64748b', fontWeight: 600 }}>
                      Rent Subtotal ({activePlan.durationMonths} × ₹{activePlan.monthlyRent.toLocaleString('en-IN')}):
                    </span>
                    <strong style={{ color: '#0f172a', fontSize: '14px' }}>₹{activePlan.subtotal.toLocaleString('en-IN')}</strong>
                  </div>

                  {activePlan.discountAmount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', color: '#16a34a' }}>
                      <span style={{ fontWeight: 600 }}>Plan Discount ({activePlan.discountPercent}%):</span>
                      <strong>-₹{activePlan.discountAmount.toLocaleString('en-IN')}</strong>
                    </div>
                  )}

                  {activePlan.electricityAmount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', color: '#b45309' }}>
                      <span style={{ fontWeight: 600 }}>Room Light Bill:</span>
                      <strong>+₹{activePlan.electricityAmount.toLocaleString('en-IN')}</strong>
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderTop: '2px solid #e2e8f0',
                      paddingTop: '10px',
                      marginTop: '10px',
                    }}
                  >
                    <div>
                      <span style={{ color: '#0f172a', fontWeight: 800, fontSize: '14px' }}>Total Have to Pay:</span>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        Calculated from Assigned Room Rent
                      </div>
                    </div>
                    <strong style={{ color: '#dc2626', fontSize: '18px', fontWeight: 900 }}>
                      ₹{activePlan.totalPayable.toLocaleString('en-IN')}
                    </strong>
                  </div>
                </div>
              )}

              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '16px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>Amount to Pay (INR) *</IonLabel>
                <IonInput
                  type="number"
                  required
                  value={amount}
                  onIonChange={(e) => setAmount(Number(e.detail.value!))}
                />
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '16px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>Payment Mode *</IonLabel>
                <IonSelect
                  value={paymentMethod}
                  onIonChange={(e) => setPaymentMethod(e.detail.value)}
                >
                  <IonSelectOption value="UPI">UPI (Google Pay / PhonePe / Paytm)</IonSelectOption>
                  <IonSelectOption value="Bank Transfer">Bank NEFT / IMPS</IonSelectOption>
                </IonSelect>
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '16px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>
                  Transaction UTR / Reference ID *
                </IonLabel>
                <IonInput
                  required
                  placeholder="12-digit UPI reference number"
                  value={transactionId}
                  onIonChange={(e) => setTransactionId(e.detail.value!)}
                />
              </IonItem>

              {/* Screenshot Upload */}
              <div style={{ marginTop: '16px', marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#64748b', marginBottom: '6px' }}>
                  Payment Screenshot Proof *
                </label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  style={{
                    display: 'block',
                    width: '100%',
                    padding: '8px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#fff',
                  }}
                  required
                />

                {previewUrl && (
                  <div style={{ marginTop: '10px', textAlign: 'center' }}>
                    <img
                      src={previewUrl}
                      alt="Payment Proof Preview"
                      style={{ maxHeight: '180px', borderRadius: '10px', border: '1px solid #e2e8f0' }}
                    />
                  </div>
                )}
              </div>

              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '24px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>Remarks (Optional)</IonLabel>
                <IonInput
                  placeholder="e.g. Paid Quarterly via GPay"
                  value={remarks}
                  onIonChange={(e) => setRemarks(e.detail.value!)}
                />
              </IonItem>

              <IonButton expand="block" type="submit" color="primary" style={{ height: '48px', fontSize: '16px' }}>
                <IonIcon icon={cloudUploadOutline} slot="start" />
                Submit Verification Proof
              </IonButton>
            </form>
          </IonCardContent>
        </IonCard>

        <IonLoading isOpen={loading} message="Submitting payment proof..." />
        <IonToast
          isOpen={!!toastMessage}
          message={toastMessage || ''}
          duration={3000}
          onDidDismiss={() => setToastMessage(null)}
          color="dark"
        />
      </IonContent>
    </IonPage>
  );
};

export default ResidentPay;
