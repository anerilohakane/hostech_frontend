import React, { useEffect, useRef, useState } from 'react';
import {
  IonPage,
  IonContent,
  IonInput,
  IonButton,
  IonIcon,
  IonLoading,
  IonToast,
  IonSelect,
  IonSelectOption,
  IonAlert,
} from '@ionic/react';
import {
  arrowForwardOutline,
  businessOutline,
  lockClosedOutline,
  mailOutline,
  personOutline,
  callOutline,
  shieldCheckmarkOutline,
  checkmarkCircleOutline,
  layersOutline,
  cashOutline,
  cardOutline,
  arrowBackOutline,
  flashOutline,
  peopleOutline,
} from 'ionicons/icons';
import { authService } from '../../services';
import {
  HOSTTECH_RAZORPAY_DISPLAY_CONFIG,
  loadRazorpayCheckoutScript,
  normalizeRazorpayContact,
} from '../../utils/razorpay';
import { GoogleMapLocationPicker } from '../../components/GoogleMapLocation';
import {
  isValidBankAccount,
  isValidEmail,
  isValidIfsc,
  isValidPhone10,
  isValidPincode,
  isValidUpi,
  normalizeIndianMobile,
} from '../../utils/validation';
import { useHistory } from 'react-router-dom';

const PLAN_PRICING: Record<string, { name: string; monthly: number; yearly: number }> = {
  test: { name: 'Test Plan (₹1)', monthly: 1, yearly: 1 },
  starter: { name: 'Starter Plan', monthly: 999, yearly: 9999 },
  growth: { name: 'Growth Plan', monthly: 1999, yearly: 19999 },
  pro: { name: 'Pro Enterprise', monthly: 3499, yearly: 34999 },
};

const RegisterPG: React.FC = () => {
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Initiating Razorpay Checkout...');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastColor, setToastColor] = useState<'danger' | 'warning' | 'success'>('danger');
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [paidPaymentId, setPaidPaymentId] = useState('');
  const [welcomeEmailSent, setWelcomeEmailSent] = useState(true);
  const [stateTouched, setStateTouched] = useState(false);
  const paymentLockRef = useRef(false);
  const history = useHistory();

  useEffect(() => {
    const handleHardwareBack = (event: Event) => {
      if (loading) {
        event.preventDefault();
        return;
      }
      if (step > 1) {
        event.preventDefault();
        setStep((prev) => Math.max(1, prev - 1));
      }
    };
    window.addEventListener('hosttech:hardware-back', handleHardwareBack);
    return () => window.removeEventListener('hosttech:hardware-back', handleHardwareBack);
  }, [step, loading]);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Owner Details
    ownerName: '',
    email: '',
    phone: '',
    password: '',
    // Step 2: PG Details
    pgName: '',
    pgType: 'Coliving',
    address: '',
    city: '',
    state: 'Maharashtra',
    pincode: '',
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined,
    mapUrl: '',
    // Step 3: Capacity, Sharing Rates & Utilities
    floorsCount: 2,
    roomsPerFloor: 7,
    rent2Sharing: 8000,
    rent3Sharing: 6500,
    rent4Sharing: 5000,
    chargeElectricity: false,
    electricityRate: 10,
    electricityBillingType: 'per_unit' as 'per_unit' | 'fixed_monthly',
    electricityFixedAmount: 500,
    // Step 4: Bank & UPI Details
    accountName: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    upiId: '',
    // Step 5: Plan & Billing Cycle
    planId: 'starter',
    billingCycle: 'monthly' as 'monthly' | 'yearly',
  });

  const selectedPlanMeta = PLAN_PRICING[formData.planId] || PLAN_PRICING.starter;
  const selectedPlanAmount =
    formData.billingCycle === 'yearly' ? selectedPlanMeta.yearly : selectedPlanMeta.monthly;

  const handleChange = (field: string, val: any) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleNext = () => {
    if (step === 1) {
      if (formData.ownerName.trim().length < 2) {
        setToastMessage('Please enter owner full name (at least 2 characters).');
        return;
      }
      if (!isValidEmail(formData.email)) {
        setToastMessage('Please enter a valid email address.');
        return;
      }
      if (!isValidPhone10(formData.phone)) {
        setToastMessage('Please enter a valid 10-digit mobile number.');
        return;
      }
    } else if (step === 2) {
      if (formData.pgName.trim().length < 2) {
        setToastMessage('Please enter PG / Hostel name (at least 2 characters).');
        return;
      }
      if (formData.address.trim().length < 4) {
        setToastMessage('Please enter complete street address (at least 4 characters).');
        return;
      }
      if (formData.city.trim().length < 2 || !formData.state?.trim()) {
        setToastMessage('Please enter PG city and state.');
        return;
      }
      if (!isValidPincode(formData.pincode)) {
        setToastMessage('Please enter a valid 6-digit Indian PIN code (e.g. 411041).');
        return;
      }
    } else if (step === 3) {
      const floors = Number(formData.floorsCount);
      const perFloor = Number(formData.roomsPerFloor);
      if (!Number.isInteger(floors) || floors < 1 || floors > 20) {
        setToastMessage('Floors count must be between 1 and 20.');
        return;
      }
      if (!Number.isInteger(perFloor) || perFloor < 1 || perFloor > 50) {
        setToastMessage('Rooms per floor must be between 1 and 50.');
        return;
      }
      if (
        !(Number(formData.rent2Sharing) > 0) ||
        !(Number(formData.rent3Sharing) > 0) ||
        !(Number(formData.rent4Sharing) > 0)
      ) {
        setToastMessage('All sharing monthly rent amounts must be greater than ₹0.');
        return;
      }
      if (formData.chargeElectricity) {
        if (formData.electricityBillingType === 'per_unit' && !(Number(formData.electricityRate) > 0)) {
          setToastMessage('Please enter a valid per-unit electricity rate greater than ₹0.');
          return;
        }
        if (formData.electricityBillingType === 'fixed_monthly' && Number(formData.electricityFixedAmount) < 0) {
          setToastMessage('Fixed monthly electricity charge cannot be negative.');
          return;
        }
      }
    } else if (step === 4) {
      const cleanAccName = String(formData.accountName || '').trim();
      const cleanBankName = String(formData.bankName || '').trim();
      const cleanUpi = String(formData.upiId || '').trim().toLowerCase();

      if (cleanAccName.length < 2 || cleanBankName.length < 2) {
        setToastMessage('Please enter Bank Account Holder Name and Bank Name.');
        return;
      }
      if (!isValidBankAccount(formData.accountNumber)) {
        setToastMessage('Please enter a valid Bank Account Number (9 to 18 digits).');
        return;
      }
      if (!isValidIfsc(formData.ifscCode)) {
        setToastMessage('Please enter a valid 11-character IFSC Code (e.g. HDFC0001234).');
        return;
      }
      if (cleanUpi && !isValidUpi(cleanUpi)) {
        setToastMessage('Invalid UPI ID format. Expected format like yourpg@okaxis.');
        return;
      }
    }
    setStep((prev) => prev + 1);
  };

  const handleProceedToPay = async () => {
    if (paymentLockRef.current || loading) return;
    paymentLockRef.current = true;
    setLoadingMessage('Preparing Razorpay Checkout...');
    setLoading(true);
    setToastColor('danger');

    let activeOrderId = '';
    try {
      const sdkLoaded = await loadRazorpayCheckoutScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error(
          'Unable to load Razorpay Checkout. Please check your internet connection and try again.'
        );
      }

      const orderRes = await authService.createSubscriptionOrder(formData);
      activeOrderId = orderRes.orderId;

      const rzp = new window.Razorpay({
        key: orderRes.keyId,
        amount: orderRes.amount,
        currency: orderRes.currency || 'INR',
        name: 'HostTech PG',
        description: orderRes.description || `${selectedPlanMeta.name} Subscription`,
        order_id: orderRes.orderId,
        prefill: {
          name: orderRes.prefill?.name || formData.ownerName,
          email: orderRes.prefill?.email || formData.email,
          contact: normalizeRazorpayContact(orderRes.prefill?.contact || formData.phone),
        },
        config: HOSTTECH_RAZORPAY_DISPLAY_CONFIG,
        notes: {
          planId: formData.planId,
          billingCycle: formData.billingCycle,
          pgName: formData.pgName,
        },
        theme: {
          color: '#326d75',
        },
        modal: {
          backdropclose: false,
          escape: true,
          ondismiss: () => {
            paymentLockRef.current = false;
            setLoading(false);
            setToastColor('warning');
            setToastMessage('Payment cancelled. Click Proceed to Pay whenever you are ready.');
            if (activeOrderId) {
              authService
                .cancelSubscriptionOrder({
                  razorpay_order_id: activeOrderId,
                  code: 'CHECKOUT_DISMISSED',
                  reason: 'User dismissed Razorpay Checkout during PG registration.',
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
          setLoadingMessage('Verifying payment & launching your PG workspace...');
          setLoading(true);
          try {
            const verifyRes: any = await authService.verifySubscriptionPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setRegisteredEmail(formData.email.trim());
            setPaidPaymentId(response.razorpay_payment_id);
            setWelcomeEmailSent(verifyRes?.emailSent !== false);
            setShowSuccessAlert(true);
          } catch (verifyErr: any) {
            setToastColor('danger');
            setToastMessage(
              verifyErr?.response?.data?.error ||
                verifyErr?.message ||
                'Payment verification failed. Please contact HostTech support if amount was debited.'
            );
          } finally {
            setLoading(false);
            paymentLockRef.current = false;
          }
        },
      });

      rzp.on('payment.failed', (failResp: any) => {
        const desc =
          failResp?.error?.description ||
          failResp?.error?.reason ||
          'Payment failed at Razorpay gateway.';
        if (activeOrderId) {
          authService
            .cancelSubscriptionOrder({
              razorpay_order_id: activeOrderId,
              razorpay_payment_id: failResp?.error?.metadata?.payment_id,
              code: failResp?.error?.code || 'PAYMENT_FAILED',
              reason: desc,
            })
            .catch(() => {});
        }
        setToastColor('danger');
        setToastMessage(`Payment Failed: ${desc}`);
        setLoading(false);
        paymentLockRef.current = false;
      });

      setLoading(false);
      rzp.open();
    } catch (err: any) {
      setToastColor('danger');
      setToastMessage(err?.response?.data?.error || err?.message || 'Unable to start Razorpay checkout.');
      setLoading(false);
      paymentLockRef.current = false;
    }
  };

  return (
    <IonPage className="register-pg-page">
      <IonContent fullscreen className="auth-content">
        <style>{`
          .register-layout {
            display: flex;
            min-height: 100vh;
            flex-direction: column;
            align-items: center;
            padding: calc(18px + var(--ion-safe-area-top, env(safe-area-inset-top, 0px))) 14px calc(40px + var(--ion-safe-area-bottom, env(safe-area-inset-bottom, 0px)));
            background: linear-gradient(180deg, #326d75 0%, #25565d 240px, #f7f5f0 240px, #f7f5f0 100%);
            font-family: var(--ion-font-family);
          }
          .register-header {
            width: 100%;
            max-width: 480px;
            color: #fff;
            padding: 10px 6px 20px;
          }
          .register-header h1 {
            font: 800 24px/1.2 'Manrope', sans-serif;
            margin: 4px 0 2px;
          }
          .register-header p {
            font-size: 11px;
            color: rgba(255,255,255,.8);
            margin: 0;
          }
          .step-indicators {
            display: flex;
            gap: 6px;
            margin-top: 14px;
          }
          .step-dot {
            flex: 1;
            height: 4px;
            border-radius: 99px;
            background: rgba(255,255,255,.3);
            transition: all 0.3s;
          }
          .step-dot.active {
            background: #f2c982;
          }
          .register-card {
            box-sizing: border-box;
            width: 100%;
            max-width: 480px;
            background: #fff;
            border-radius: 20px;
            padding: 24px 20px;
            border: 1px solid #ece8df;
            box-shadow: 0 12px 30px rgba(37,86,93,.08);
          }
          .rg-row-2 {
            display: flex;
            gap: 8px;
          }
          .rg-grid-3 {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 8px;
          }
          @media (max-width: 390px) {
            .register-card {
              padding: 18px 14px;
            }
            .rg-row-2 {
              flex-direction: column;
              gap: 0;
            }
            .rg-grid-3 {
              grid-template-columns: 1fr;
            }
          }
          .step-title {
            font: 800 17px/1.2 'Manrope', sans-serif;
            color: #303b3c;
            margin: 0 0 16px;
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .step-title ion-icon {
            color: #326d75;
          }
          .form-group {
            margin-bottom: 14px;
          }
          .form-group label {
            display: block;
            font-size: 11px;
            font-weight: 700;
            color: #4f5f5c;
            margin-bottom: 5px;
          }
          .custom-input {
            border: 1.5px solid #e2ddd4;
            border-radius: 12px;
            padding: 8px 12px;
            font-size: 13px;
            background: #fcfbf9;
            color: #303b3c;
          }
          .billing-toggle-wrap {
            display: flex;
            background: #eef3f2;
            padding: 4px;
            border-radius: 12px;
            margin-bottom: 16px;
            gap: 4px;
          }
          .billing-toggle-btn {
            flex: 1;
            padding: 9px 12px;
            border-radius: 9px;
            border: 0;
            background: transparent;
            font-size: 12px;
            font-weight: 700;
            color: #556c67;
            cursor: pointer;
            transition: all 0.2s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
          }
          .billing-toggle-btn.active {
            background: #fff;
            color: #326d75;
            box-shadow: 0 2px 8px rgba(37,86,93,0.12);
          }
          .save-badge {
            background: #f2c982;
            color: #4a3810;
            font-size: 9px;
            font-weight: 800;
            padding: 2px 6px;
            border-radius: 99px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          .plan-box {
            position: relative;
            border: 1.5px solid #e2ddd4;
            border-radius: 14px;
            padding: 14px;
            margin-bottom: 12px;
            cursor: pointer;
            transition: all 0.2s;
          }
          .plan-box.selected {
            border-color: #326d75;
            background: #f0f7f6;
            box-shadow: 0 4px 14px rgba(50,109,117,0.1);
          }
          .plan-box-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
          }
          .plan-box strong {
            display: block;
            font-size: 14px;
            color: #303b3c;
          }
          .plan-box span.price {
            display: block;
            font-size: 15px;
            color: #326d75;
            font-weight: 800;
            margin-top: 2px;
          }
          .plan-box .billed-text {
            font-size: 10px;
            color: #7c8e8a;
          }
          .btn-actions {
            display: flex;
            gap: 10px;
            margin-top: 22px;
          }
        `}</style>

        <div className="register-layout">
          <div className="register-header">
            <span style={{ fontSize: '10px', fontWeight: 800, color: '#f2c982', letterSpacing: '.12em' }}>
              HOSTTECH SAAS ONBOARDING
            </span>
            <h1>Register Your PG</h1>
            <p>Step {step} of 5: Setup your independent PG workspace.</p>
            <div className="step-indicators">
              <div className={`step-dot ${step >= 1 ? 'active' : ''}`} />
              <div className={`step-dot ${step >= 2 ? 'active' : ''}`} />
              <div className={`step-dot ${step >= 3 ? 'active' : ''}`} />
              <div className={`step-dot ${step >= 4 ? 'active' : ''}`} />
              <div className={`step-dot ${step >= 5 ? 'active' : ''}`} />
            </div>
          </div>

          <div className="register-card">
            {step === 1 && (
              <div>
                <h2 className="step-title"><IonIcon icon={personOutline} /> PG Owner Information</h2>
                <div className="form-group">
                  <label>Full Name</label>
                  <IonInput
                    className="custom-input"
                    placeholder="e.g. Ramesh Sharma"
                    value={formData.ownerName}
                    onIonInput={(e) => handleChange('ownerName', e.detail.value)}
                    onIonChange={(e) => handleChange('ownerName', e.detail.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Email Address</label>
                  <IonInput
                    className="custom-input"
                    type="email"
                    placeholder="owner@yourpg.com"
                    value={formData.email}
                    onIonInput={(e) => handleChange('email', e.detail.value)}
                    onIonChange={(e) => handleChange('email', e.detail.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Mobile Number</label>
                  <IonInput
                    className="custom-input"
                    type="tel"
                    inputmode="numeric"
                    maxlength={10}
                    placeholder="10-digit mobile number"
                    value={formData.phone}
                    onIonInput={(e) => handleChange('phone', normalizeIndianMobile(e.detail.value))}
                    onIonChange={(e) => handleChange('phone', normalizeIndianMobile(e.detail.value))}
                  />
                  {formData.phone && !isValidPhone10(formData.phone) && (
                    <span style={{ fontSize: '10px', color: '#e53935', marginTop: '4px', display: 'block' }}>
                      Enter a valid 10-digit mobile number.
                    </span>
                  )}
                </div>
                <div style={{ background: '#f0f7f6', border: '1px solid #d0e4e0', borderRadius: '12px', padding: '12px 14px', marginTop: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#326d75', fontWeight: 800, fontSize: '12px' }}>
                    <IonIcon icon={mailOutline} style={{ fontSize: '16px' }} />
                    <span>Auto-Generated Secure Password</span>
                  </div>
                  <p style={{ fontSize: '11px', color: '#526662', margin: '4px 0 0', lineHeight: 1.4 }}>
                    Your login password will be system-generated and emailed to <strong>{formData.email || 'your email'}</strong> immediately after onboarding.
                  </p>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="step-title"><IonIcon icon={businessOutline} /> PG Business Profile</h2>
                <div className="form-group">
                  <label>PG / Hostel Name</label>
                  <IonInput
                    className="custom-input"
                    placeholder="e.g. Stanza Co-Living"
                    value={formData.pgName}
                    onIonInput={(e) => handleChange('pgName', e.detail.value)}
                    onIonChange={(e) => handleChange('pgName', e.detail.value)}
                  />
                </div>
                <div className="form-group">
                  <label>PG Type</label>
                  <IonSelect
                    className="custom-input"
                    value={formData.pgType}
                    onIonChange={(e) => handleChange('pgType', e.detail.value)}
                  >
                    <IonSelectOption value="Coliving">Co-Living (Unisex)</IonSelectOption>
                    <IonSelectOption value="Gents">Gents PG</IonSelectOption>
                    <IonSelectOption value="Ladies">Ladies PG</IonSelectOption>
                  </IonSelect>
                </div>
                <div className="form-group">
                  <label>Street Address</label>
                  <IonInput
                    className="custom-input"
                    placeholder="Plot 42, Green Glen Layout"
                    value={formData.address}
                    onIonInput={(e) => handleChange('address', e.detail.value)}
                    onIonChange={(e) => handleChange('address', e.detail.value)}
                  />
                </div>
                <div className="form-group">
                  <label>State & City</label>
                  <div className="rg-row-2">
                    <IonSelect
                      className="custom-input"
                      style={{ flex: 1.2 }}
                      value={formData.state}
                      placeholder="Select State"
                      onIonChange={(e) => {
                        setStateTouched(true);
                        handleChange('state', e.detail.value);
                      }}
                    >
                      <IonSelectOption value="Maharashtra">Maharashtra</IonSelectOption>
                      <IonSelectOption value="Karnataka">Karnataka</IonSelectOption>
                      <IonSelectOption value="Delhi">Delhi</IonSelectOption>
                      <IonSelectOption value="Uttar Pradesh">Uttar Pradesh</IonSelectOption>
                      <IonSelectOption value="Telangana">Telangana</IonSelectOption>
                      <IonSelectOption value="Tamil Nadu">Tamil Nadu</IonSelectOption>
                      <IonSelectOption value="Gujarat">Gujarat</IonSelectOption>
                      <IonSelectOption value="Rajasthan">Rajasthan</IonSelectOption>
                      <IonSelectOption value="West Bengal">West Bengal</IonSelectOption>
                      <IonSelectOption value="Madhya Pradesh">Madhya Pradesh</IonSelectOption>
                      <IonSelectOption value="Haryana">Haryana</IonSelectOption>
                      <IonSelectOption value="Punjab">Punjab</IonSelectOption>
                      <IonSelectOption value="Kerala">Kerala</IonSelectOption>
                      <IonSelectOption value="Andhra Pradesh">Andhra Pradesh</IonSelectOption>
                      <IonSelectOption value="Other">Other State</IonSelectOption>
                    </IonSelect>
                    <IonInput
                      className="custom-input"
                      style={{ flex: 1 }}
                      placeholder="e.g. Pune"
                      value={formData.city}
                      onIonInput={(e) => handleChange('city', e.detail.value)}
                      onIonChange={(e) => handleChange('city', e.detail.value)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Pincode (6 Digits)</label>
                  <IonInput
                    className="custom-input"
                    type="tel"
                    inputmode="numeric"
                    maxlength={6}
                    placeholder="e.g. 411041"
                    value={formData.pincode}
                    onIonInput={(e) => handleChange('pincode', (e.detail.value || '').replace(/\D/g, '').slice(0, 6))}
                    onIonChange={(e) => handleChange('pincode', (e.detail.value || '').replace(/\D/g, '').slice(0, 6))}
                  />
                  {formData.pincode && !/^[1-9][0-9]{5}$/.test(String(formData.pincode).trim()) && (
                    <span style={{ fontSize: '10px', color: '#e53935', marginTop: '4px', display: 'block' }}>
                      Please enter a valid 6-digit PIN code.
                    </span>
                  )}
                </div>

                <GoogleMapLocationPicker
                  propertyName={formData.pgName}
                  allowStateOverride={!stateTouched}
                  value={{
                    address: formData.address,
                    city: formData.city,
                    state: formData.state,
                    pincode: formData.pincode,
                    latitude: formData.latitude,
                    longitude: formData.longitude,
                    mapUrl: formData.mapUrl,
                  }}
                  onChange={(updates) => {
                    setFormData((prev) => ({
                      ...prev,
                      ...(updates.address !== undefined ? { address: updates.address } : {}),
                      ...(updates.city !== undefined ? { city: updates.city } : {}),
                      ...(updates.state !== undefined ? { state: updates.state } : {}),
                      ...(updates.pincode !== undefined ? { pincode: updates.pincode } : {}),
                      ...(updates.latitude !== undefined ? { latitude: updates.latitude } : {}),
                      ...(updates.longitude !== undefined ? { longitude: updates.longitude } : {}),
                      ...(updates.mapUrl !== undefined ? { mapUrl: updates.mapUrl } : {}),
                    }));
                  }}
                />
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="step-title"><IonIcon icon={layersOutline} /> Initial Room Capacity</h2>
                <div className="rg-row-2">
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Floors Count</label>
                    <IonInput
                      className="custom-input"
                      type="number"
                      value={formData.floorsCount}
                      onIonChange={(e) => handleChange('floorsCount', Number(e.detail.value))}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Rooms Per Floor</label>
                    <IonInput
                      className="custom-input"
                      type="number"
                      value={formData.roomsPerFloor}
                      onIonChange={(e) => handleChange('roomsPerFloor', Number(e.detail.value))}
                    />
                  </div>
                </div>

                {/* Sharing Wise Rent Inputs */}
                <div style={{ marginTop: '10px', marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#326d75', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
                    <IonIcon icon={peopleOutline} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                    Sharing-Wise Monthly Rent (₹)
                  </label>
                  <p style={{ fontSize: '11px', color: '#7c8e8a', margin: '0 0 10px' }}>
                    Set rent amount according to sharing occupancy:
                  </p>

                  <div className="rg-grid-3">
                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '10px' }}>2-Sharing</label>
                      <IonInput
                        className="custom-input"
                        type="number"
                        placeholder="₹8,000"
                        value={formData.rent2Sharing}
                        onIonChange={(e) => handleChange('rent2Sharing', Number(e.detail.value))}
                      />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '10px' }}>3-Sharing</label>
                      <IonInput
                        className="custom-input"
                        type="number"
                        placeholder="₹6,500"
                        value={formData.rent3Sharing}
                        onIonChange={(e) => handleChange('rent3Sharing', Number(e.detail.value))}
                      />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '10px' }}>4-Sharing</label>
                      <IonInput
                        className="custom-input"
                        type="number"
                        placeholder="₹5,000"
                        value={formData.rent4Sharing}
                        onIonChange={(e) => handleChange('rent4Sharing', Number(e.detail.value))}
                      />
                    </div>
                  </div>
                </div>

                {/* Electricity / Light Bill Toggle */}
                <div
                  style={{
                    border: '1.5px solid #e2ddd4',
                    borderRadius: '14px',
                    padding: '12px 14px',
                    background: formData.chargeElectricity ? '#f0f7f6' : '#fcfbf9',
                    borderColor: formData.chargeElectricity ? '#326d75' : '#e2ddd4',
                    transition: 'all 0.2s',
                    marginTop: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          background: formData.chargeElectricity ? '#326d75' : '#eaf1ee',
                          color: formData.chargeElectricity ? '#fff' : '#326d75',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: '16px',
                        }}
                      >
                        <IonIcon icon={flashOutline} />
                      </div>
                      <div>
                        <strong style={{ fontSize: '12px', color: '#303b3c', display: 'block' }}>
                          Charge Light Bill Separately?
                        </strong>
                        <span style={{ fontSize: '10px', color: '#7c8e8a' }}>
                          Collect electricity charges extra from tenants
                        </span>
                      </div>
                    </div>

                    <label style={{ position: 'relative', display: 'inline-block', width: '42px', height: '24px', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={formData.chargeElectricity}
                        onChange={(e) => handleChange('chargeElectricity', e.target.checked)}
                        style={{ opacity: 0, width: 0, height: 0 }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          cursor: 'pointer',
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          backgroundColor: formData.chargeElectricity ? '#326d75' : '#ccc',
                          transition: '.3s',
                          borderRadius: '24px',
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            content: '""',
                            height: '18px',
                            width: '18px',
                            left: formData.chargeElectricity ? '20px' : '3px',
                            bottom: '3px',
                            backgroundColor: 'white',
                            transition: '.3s',
                            borderRadius: '50%',
                          }}
                        />
                      </span>
                    </label>
                  </div>

                  {formData.chargeElectricity && (
                    <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #ced8d5' }}>
                      <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, color: '#4f5f5c', marginBottom: '6px' }}>
                        How do you bill electricity?
                      </label>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                        <button
                          type="button"
                          onClick={() => handleChange('electricityBillingType', 'per_unit')}
                          style={{
                            flex: 1,
                            padding: '6px 8px',
                            fontSize: '11px',
                            fontWeight: 700,
                            borderRadius: '8px',
                            border: '1px solid',
                            borderColor: formData.electricityBillingType === 'per_unit' ? '#326d75' : '#d2dbd7',
                            background: formData.electricityBillingType === 'per_unit' ? '#326d75' : '#fff',
                            color: formData.electricityBillingType === 'per_unit' ? '#fff' : '#4f5f5c',
                          }}
                        >
                          Per Unit Meter
                        </button>
                        <button
                          type="button"
                          onClick={() => handleChange('electricityBillingType', 'fixed_monthly')}
                          style={{
                            flex: 1,
                            padding: '6px 8px',
                            fontSize: '11px',
                            fontWeight: 700,
                            borderRadius: '8px',
                            border: '1px solid',
                            borderColor: formData.electricityBillingType === 'fixed_monthly' ? '#326d75' : '#d2dbd7',
                            background: formData.electricityBillingType === 'fixed_monthly' ? '#326d75' : '#fff',
                            color: formData.electricityBillingType === 'fixed_monthly' ? '#fff' : '#4f5f5c',
                          }}
                        >
                          Fixed Monthly / Tenant
                        </button>
                      </div>

                      {formData.electricityBillingType === 'per_unit' ? (
                        <div className="form-group" style={{ margin: 0 }}>
                          <label style={{ fontSize: '10px' }}>Rate per Electricity Unit (₹/kWh)</label>
                          <IonInput
                            className="custom-input"
                            type="number"
                            placeholder="e.g. 10"
                            value={formData.electricityRate}
                            onIonChange={(e) => handleChange('electricityRate', Number(e.detail.value))}
                          />
                        </div>
                      ) : (
                        <div className="form-group" style={{ margin: 0 }}>
                          <label style={{ fontSize: '10px' }}>Fixed Monthly Electricity Charge (₹)</label>
                          <IonInput
                            className="custom-input"
                            type="number"
                            placeholder="e.g. 500"
                            value={formData.electricityFixedAmount}
                            onIonChange={(e) => handleChange('electricityFixedAmount', Number(e.detail.value))}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 4 && (
              <div>
                <h2 className="step-title"><IonIcon icon={cardOutline} /> PG Bank & UPI Details</h2>
                <p style={{ fontSize: '11px', color: '#6d7b78', margin: '0 0 14px' }}>
                  Add the bank account & UPI ID where your PG will receive tenant rent payments:
                </p>
                <div className="form-group">
                  <label>Account Holder Name *</label>
                  <IonInput
                    className="custom-input"
                    placeholder="e.g. Stanza Hospitality Pvt Ltd"
                    value={formData.accountName}
                    onIonInput={(e) => handleChange('accountName', e.detail.value)}
                    onIonChange={(e) => handleChange('accountName', e.detail.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Bank Name *</label>
                  <IonInput
                    className="custom-input"
                    placeholder="e.g. HDFC Bank / SBI / ICICI Bank"
                    value={formData.bankName}
                    onIonInput={(e) => handleChange('bankName', e.detail.value)}
                    onIonChange={(e) => handleChange('bankName', e.detail.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Bank Account Number *</label>
                  <IonInput
                    className="custom-input"
                    type="tel"
                    inputmode="numeric"
                    maxlength={18}
                    placeholder="9 to 18 digit account number"
                    value={formData.accountNumber}
                    onIonInput={(e) => handleChange('accountNumber', (e.detail.value || '').replace(/\D/g, '').slice(0, 18))}
                    onIonChange={(e) => handleChange('accountNumber', (e.detail.value || '').replace(/\D/g, '').slice(0, 18))}
                  />
                </div>
                <div className="form-group">
                  <label>IFSC Code *</label>
                  <IonInput
                    className="custom-input"
                    maxlength={11}
                    placeholder="e.g. HDFC0001234"
                    value={formData.ifscCode}
                    onIonInput={(e) =>
                      handleChange('ifscCode', (e.detail.value || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 11))
                    }
                    onIonChange={(e) =>
                      handleChange('ifscCode', (e.detail.value || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 11))
                    }
                  />
                  {formData.ifscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(String(formData.ifscCode).trim()) && (
                    <span style={{ fontSize: '10px', color: '#e53935', marginTop: '4px', display: 'block' }}>
                      Enter a valid 11-character IFSC code (e.g. HDFC0001234).
                    </span>
                  )}
                </div>
                <div className="form-group">
                  <label>Official UPI ID (Optional — Recommended for Rent Collection)</label>
                  <IonInput
                    className="custom-input"
                    placeholder="e.g. yourpg@okhdfcbank"
                    value={formData.upiId}
                    onIonInput={(e) => handleChange('upiId', (e.detail.value || '').trim().toLowerCase())}
                    onIonChange={(e) => handleChange('upiId', (e.detail.value || '').trim().toLowerCase())}
                  />
                  {formData.upiId && !/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(String(formData.upiId).trim()) && (
                    <span style={{ fontSize: '10px', color: '#e53935', marginTop: '4px', display: 'block' }}>
                      Enter a valid UPI ID format (e.g. yourpg@okaxis).
                    </span>
                  )}
                </div>
                <div style={{ background: '#f0f7f6', border: '1px solid #d0e4e0', borderRadius: '12px', padding: '10px 12px', marginTop: '8px' }}>
                  <p style={{ fontSize: '11px', color: '#3e5450', margin: 0, lineHeight: 1.4 }}>
                    Tenants will use these details for future rent payments. You can update your Bank Account or UPI ID anytime from your Owner Profile.
                  </p>
                </div>
              </div>
            )}

            {step === 5 && (
              <div>
                <h2 className="step-title"><IonIcon icon={cashOutline} /> Choose Subscription Plan</h2>
                <p style={{ fontSize: '11px', color: '#6d7b78', margin: '0 0 14px' }}>
                  Select your subscription plan and billing cycle below to activate your PG workspace:
                </p>

                {/* Monthly / Yearly Toggle */}
                <div className="billing-toggle-wrap">
                  <button
                    type="button"
                    className={`billing-toggle-btn ${formData.billingCycle === 'monthly' ? 'active' : ''}`}
                    onClick={() => handleChange('billingCycle', 'monthly')}
                  >
                    Monthly Billing
                  </button>
                  <button
                    type="button"
                    className={`billing-toggle-btn ${formData.billingCycle === 'yearly' ? 'active' : ''}`}
                    onClick={() => handleChange('billingCycle', 'yearly')}
                  >
                    <span>Yearly Billing</span>
                    <span className="save-badge">Save ~17%</span>
                  </button>
                </div>

                {/* Plan Options */}
                <div
                  className={`plan-box ${formData.planId === 'test' ? 'selected' : ''}`}
                  onClick={() => handleChange('planId', 'test')}
                >
                  <div className="plan-box-header">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <strong>Test Plan (₹1)</strong>
                        <span style={{ fontSize: '9px', fontWeight: 800, background: '#f59e0b', color: '#fff', padding: '1px 6px', borderRadius: '4px' }}>
                          TESTING
                        </span>
                      </div>
                      <span className="price">
                        {formData.billingCycle === 'monthly' ? '₹1 / mo' : '₹1 / yr'}
                      </span>
                      <span className="billed-text">
                        {formData.billingCycle === 'monthly' ? 'Live Razorpay ₹1 test plan' : 'Annual ₹1 test plan'}
                      </span>
                    </div>
                    {formData.planId === 'test' && (
                      <IonIcon icon={checkmarkCircleOutline} style={{ color: '#326d75', fontSize: '20px' }} />
                    )}
                  </div>
                  <p style={{ fontSize: '11px', color: '#6d7b78', margin: '6px 0 0' }}>
                    For testing PG onboarding &amp; live Razorpay payment flow (up to 5 rooms, 1 PG).
                  </p>
                </div>

                <div
                  className={`plan-box ${formData.planId === 'starter' ? 'selected' : ''}`}
                  onClick={() => handleChange('planId', 'starter')}
                >
                  <div className="plan-box-header">
                    <div>
                      <strong>Starter Plan</strong>
                      <span className="price">
                        {formData.billingCycle === 'monthly' ? '₹999 / mo' : '₹9,999 / yr'}
                      </span>
                      <span className="billed-text">
                        {formData.billingCycle === 'monthly' ? 'Billed monthly' : 'Billed annually (Save ₹1,989)'}
                      </span>
                    </div>
                    {formData.planId === 'starter' && (
                      <IonIcon icon={checkmarkCircleOutline} style={{ color: '#326d75', fontSize: '20px' }} />
                    )}
                  </div>
                  <p style={{ fontSize: '11px', color: '#6d7b78', margin: '6px 0 0' }}>
                    Up to 15 rooms, mobile resident portal, digital rent receipts.
                  </p>
                </div>

                <div
                  className={`plan-box ${formData.planId === 'growth' ? 'selected' : ''}`}
                  onClick={() => handleChange('planId', 'growth')}
                >
                  <div className="plan-box-header">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <strong>Growth Plan</strong>
                        <span style={{ fontSize: '9px', fontWeight: 800, background: '#326d75', color: '#fff', padding: '1px 6px', borderRadius: '4px' }}>
                          POPULAR
                        </span>
                      </div>
                      <span className="price">
                        {formData.billingCycle === 'monthly' ? '₹1,999 / mo' : '₹19,999 / yr'}
                      </span>
                      <span className="billed-text">
                        {formData.billingCycle === 'monthly' ? 'Billed monthly' : 'Billed annually (Save ₹3,989)'}
                      </span>
                    </div>
                    {formData.planId === 'growth' && (
                      <IonIcon icon={checkmarkCircleOutline} style={{ color: '#326d75', fontSize: '20px' }} />
                    )}
                  </div>
                  <p style={{ fontSize: '11px', color: '#6d7b78', margin: '6px 0 0' }}>
                    Up to 50 rooms, auto rent reminders, resident KYC documents, complaint desk.
                  </p>
                </div>

                <div
                  className={`plan-box ${formData.planId === 'pro' ? 'selected' : ''}`}
                  onClick={() => handleChange('planId', 'pro')}
                >
                  <div className="plan-box-header">
                    <div>
                      <strong>Pro Enterprise</strong>
                      <span className="price">
                        {formData.billingCycle === 'monthly' ? '₹3,499 / mo' : '₹34,999 / yr'}
                      </span>
                      <span className="billed-text">
                        {formData.billingCycle === 'monthly' ? 'Billed monthly' : 'Billed annually (Save ₹6,989)'}
                      </span>
                    </div>
                    {formData.planId === 'pro' && (
                      <IonIcon icon={checkmarkCircleOutline} style={{ color: '#326d75', fontSize: '20px' }} />
                    )}
                  </div>
                  <p style={{ fontSize: '11px', color: '#6d7b78', margin: '6px 0 0' }}>
                    Up to 200 rooms, custom branding, multi-property management, priority vendor support.
                  </p>
                </div>

                {/* Razorpay Checkout Summary */}
                <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1.5px solid #edf0ee' }}>
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #f3faf9 0%, #ffffff 100%)',
                      border: '1.5px solid #326d75',
                      borderRadius: '14px',
                      padding: '14px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 800, color: '#1b3b40' }}>
                        {selectedPlanMeta.name} ({formData.billingCycle === 'yearly' ? 'Annual' : 'Monthly'})
                      </span>
                      <span style={{ fontSize: '16px', fontWeight: 800, color: '#326d75' }}>
                        ₹{selectedPlanAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p style={{ fontSize: '11px', color: '#5c6e70', margin: '0 0 10px' }}>
                      Pay securely via Razorpay using UPI (GPay, PhonePe, Paytm), Cards, NetBanking, or Wallets.
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#eef7f6', padding: '8px 10px', borderRadius: '8px' }}>
                      <IonIcon icon={shieldCheckmarkOutline} style={{ color: '#326d75', fontSize: '16px', flexShrink: 0 }} />
                      <span style={{ fontSize: '10px', color: '#25555c' }}>
                        Clicking Proceed to Pay redirects you to Razorpay Checkout. Your PG workspace activates immediately after verification.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="btn-actions">
              {step > 1 && (
                <IonButton
                  fill="outline"
                  disabled={loading}
                  style={{ flex: 1, '--border-color': '#326d75', '--color': '#326d75' }}
                  onClick={() => setStep((p) => p - 1)}
                >
                  <IonIcon icon={arrowBackOutline} slot="start" /> Back
                </IonButton>
              )}
              {step < 5 ? (
                <IonButton style={{ flex: 2, '--background': '#326d75' }} onClick={handleNext}>
                  Next <IonIcon icon={arrowForwardOutline} slot="end" />
                </IonButton>
              ) : (
                <IonButton
                  disabled={loading}
                  style={{ flex: 2, '--background': '#326d75' }}
                  onClick={handleProceedToPay}
                >
                  Proceed to Pay ₹{selectedPlanAmount.toLocaleString('en-IN')}{' '}
                  <IonIcon icon={arrowForwardOutline} slot="end" />
                </IonButton>
              )}
            </div>

            <div style={{ textAlign: 'center', marginTop: '16px' }}>
              <span style={{ fontSize: '11px', color: '#7c8e8a' }}>Already have a PG account? </span>
              <a href="/login" style={{ fontSize: '11px', color: '#326d75', fontWeight: 700 }}>Log In</a>
            </div>
          </div>
        </div>

        <IonLoading isOpen={loading} message={loadingMessage} />
        <IonToast
          isOpen={!!toastMessage}
          message={toastMessage || ''}
          duration={3000}
          onDidDismiss={() => setToastMessage(null)}
          color={toastColor}
        />

        <IonAlert
          isOpen={showSuccessAlert}
          header="Payment & Registration Successful! 🎉"
          subHeader="Your PG Workspace is Active"
          message={
            welcomeEmailSent
              ? `Payment confirmed${paidPaymentId ? ` (${paidPaymentId})` : ''}! Your PG account is active and login credentials have been sent to ${registeredEmail}. Please check your inbox (and Spam/Promotions folder) and log in.`
              : `Payment confirmed${paidPaymentId ? ` (${paidPaymentId})` : ''} and your PG workspace is active for ${registeredEmail}, but welcome email delivery could not complete automatically. Please use "Forgot Password" on the Login page with ${registeredEmail} to set your password and log in.`
          }
          buttons={[
            {
              text: 'Go to Login',
              role: 'confirm',
              handler: () => {
                setShowSuccessAlert(false);
                history.replace('/login');
              },
            },
          ]}
        />
      </IonContent>
    </IonPage>
  );
};

export default RegisterPG;
