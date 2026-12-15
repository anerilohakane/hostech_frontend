import React, { useEffect, useRef, useState } from 'react';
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
  IonButton,
  IonIcon,
  IonList,
  IonBadge,
  IonAlert,
  IonModal,
  IonInput,
  IonToast,
  IonButtons,
  IonBackButton,
} from '@ionic/react';
import {
  personCircleOutline,
  mailOutline,
  callOutline,
  businessOutline,
  shieldCheckmarkOutline,
  logOutOutline,
  createOutline,
  lockClosedOutline,
  closeOutline,
  cardOutline,
  flashOutline,
  walletOutline,
  alertCircleOutline,
  calendarOutline,
  checkmarkCircleOutline,
  arrowForwardOutline,
} from 'ionicons/icons';
import { useAuth } from '../../context/AuthContext';
import { propertyService, settingsService, authService, subscriptionService } from '../../services';
import {
  ensureRazorpayCheckoutReady,
  openHostTechRazorpayCheckout,
} from '../../utils/razorpay';
import { useHistory } from 'react-router-dom';

const AdminProfilePage: React.FC = () => {
  const { user, logout, refreshUser } = useAuth();
  const [properties, setProperties] = useState<any[]>([]);
  const [appSettings, setAppSettings] = useState<any>(null);
  const [ownerUpiDetails, setOwnerUpiDetails] = useState<{
    upiId?: string;
    accountHolderName?: string;
    verificationStatus?: string;
  } | null>(null);
  const [showLogoutAlert, setShowLogoutAlert] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [bankingModalOpen, setBankingModalOpen] = useState(false);
  const [lightBillingModalOpen, setLightBillingModalOpen] = useState(false);
  const [planDiscountModalOpen, setPlanDiscountModalOpen] = useState(false);
  const [subscription, setSubscription] = useState<any>(null);
  const [availablePlans, setAvailablePlans] = useState<any[]>([]);
  const [renewModalOpen, setRenewModalOpen] = useState(false);
  const [renewPlanId, setRenewPlanId] = useState<string>('starter');
  const [renewCycle, setRenewCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [renewing, setRenewing] = useState(false);
  const renewLockRef = useRef(false);

  // Edit Form State
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    password: '',
  });

  // Banking Form State
  const [bankingForm, setBankingForm] = useState({
    upiId: '',
    accountName: '',
    accountNumber: '',
    ifscCode: '',
    bankName: '',
  });

  // Light Billing Form State
  const [lightBillingForm, setLightBillingForm] = useState({
    chargeElectricitySeparately: false,
    electricityBillingType: 'per_unit' as 'per_unit' | 'fixed_monthly',
    electricityRatePerUnit: 10,
    electricityFixedMonthly: 500,
  });

  // Plan Discount Form State
  const [discountForm, setDiscountForm] = useState({
    enablePlanDiscounts: false,
    quarterlyDiscountPercent: 5,
    yearlyDiscountPercent: 10,
  });

  const fetchData = async () => {
    try {
      const [props, settingsPayload, meRes, subRes] = await Promise.all([
        propertyService.getAll(),
        settingsService.getFullSettings(),
        authService.getMe(),
        subscriptionService.getMySubscription().catch(() => null),
      ]);
      const sets = settingsPayload?.settings || settingsPayload;
      setProperties(props);
      setAppSettings(sets);
      if (settingsPayload?.upiDetails) {
        setOwnerUpiDetails(settingsPayload.upiDetails);
      }
      if (subRes?.subscription) {
        setSubscription(subRes.subscription);
        setRenewPlanId(subRes.subscription.planId || 'starter');
        setRenewCycle(subRes.subscription.billingCycle === 'yearly' ? 'yearly' : 'monthly');
      } else if (meRes?.subscription) {
        setSubscription(meRes.subscription);
        setRenewPlanId(meRes.subscription.planId || 'starter');
        setRenewCycle(meRes.subscription.billingCycle === 'yearly' ? 'yearly' : 'monthly');
      }
      if (subRes?.availablePlans) {
        setAvailablePlans(subRes.availablePlans);
      }
      if (sets) {
        setBankingForm({
          upiId: settingsPayload?.upiDetails?.upiId || (sets.upiId && sets.upiId !== 'pgpay@upi' ? sets.upiId : ''),
          accountName: settingsPayload?.upiDetails?.accountHolderName || sets.bankDetails?.accountName || '',
          accountNumber: sets.bankDetails?.accountNumber || '',
          ifscCode: sets.bankDetails?.ifscCode || '',
          bankName: sets.bankDetails?.bankName || '',
        });
        setLightBillingForm({
          chargeElectricitySeparately: Boolean(sets.chargeElectricitySeparately),
          electricityBillingType: sets.electricityBillingType || 'per_unit',
          electricityRatePerUnit: Number(sets.electricityRatePerUnit) || 10,
          electricityFixedMonthly: Number(sets.electricityFixedMonthly) || 500,
        });
        if (sets.planDiscounts) {
          setDiscountForm({
            enablePlanDiscounts: Boolean(sets.planDiscounts.enablePlanDiscounts),
            quarterlyDiscountPercent: Number(sets.planDiscounts.quarterlyDiscountPercent) || 5,
            yearlyDiscountPercent: Number(sets.planDiscounts.yearlyDiscountPercent) || 10,
          });
        }
      }
      if (meRes?.user) {
        setEditForm({
          name: meRes.user.name || '',
          phone: meRes.user.phone || '',
          password: '',
        });
      }
    } catch (err) {
      console.error('Error fetching admin profile data', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleLogout = () => {
    logout();
    history.replace('/login');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authService.updateProfile({
        name: editForm.name,
        phone: editForm.phone,
        password: editForm.password ? editForm.password : undefined,
      });
      setToastMessage('Profile updated successfully!');
      setEditModalOpen(false);
      await refreshUser();
      await fetchData();
    } catch (err: any) {
      setToastMessage(err.response?.data?.error || 'Failed to update profile');
    }
  };

  const handleSaveBanking = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUpi = bankingForm.upiId.trim().toLowerCase();
    const cleanHolder = bankingForm.accountName.trim();
    if (cleanUpi && !/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(cleanUpi)) {
      setToastMessage('Invalid UPI ID format. Expected format like username@bank (e.g. yourpg@okaxis).');
      return;
    }
    try {
      await settingsService.updateSettings({
        upiId: cleanUpi,
        upiAccountHolderName: cleanHolder,
        bankDetails: {
          accountName: cleanHolder,
          accountNumber: bankingForm.accountNumber.trim(),
          ifscCode: bankingForm.ifscCode.trim().toUpperCase(),
          bankName: bankingForm.bankName.trim(),
        },
      });
      setToastMessage(
        cleanUpi
          ? 'UPI ID updated (format validated). Future tenant UPI requests will use this UPI ID.'
          : 'Banking details updated!'
      );
      setBankingModalOpen(false);
      await fetchData();
    } catch (err: any) {
      setToastMessage(err.response?.data?.error || 'Failed to update banking details');
    }
  };

  const handleSaveLightBilling = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await settingsService.updateSettings({
        chargeElectricitySeparately: lightBillingForm.chargeElectricitySeparately,
        electricityBillingType: lightBillingForm.electricityBillingType,
        electricityRatePerUnit: Number(lightBillingForm.electricityRatePerUnit),
        electricityFixedMonthly: Number(lightBillingForm.electricityFixedMonthly),
      });
      setToastMessage('Light billing configuration updated!');
      setLightBillingModalOpen(false);
      await fetchData();
    } catch (err: any) {
      setToastMessage(err.response?.data?.error || 'Failed to update light billing configuration');
    }
  };

  const handleSaveDiscounts = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await settingsService.updateSettings({
        planDiscounts: {
          enablePlanDiscounts: discountForm.enablePlanDiscounts,
          quarterlyDiscountPercent: Number(discountForm.quarterlyDiscountPercent) || 0,
          yearlyDiscountPercent: Number(discountForm.yearlyDiscountPercent) || 0,
        },
      });
      setToastMessage('Plan discount settings updated!');
      setPlanDiscountModalOpen(false);
      await fetchData();
    } catch (err: any) {
      setToastMessage(err.response?.data?.error || 'Failed to update plan discounts');
    }
  };

  const handleRenewSubscription = async () => {
    if (renewLockRef.current || renewing) return;
    renewLockRef.current = true;
    setRenewing(true);
    let activeOrderId = '';

    try {
      const sdkLoaded = await ensureRazorpayCheckoutReady();
      if (!sdkLoaded) {
        throw new Error('Unable to load Razorpay Checkout. Please check your internet connection.');
      }

      const orderRes = await subscriptionService.createRenewalOrder({
        planId: renewPlanId,
        billingCycle: renewCycle,
      });
      activeOrderId = orderRes.orderId;

      await openHostTechRazorpayCheckout({
        key: orderRes.keyId,
        amount: orderRes.amount,
        currency: orderRes.currency || 'INR',
        name: 'HostTech PG',
        description: orderRes.description || 'PG Subscription Renewal',
        order_id: orderRes.orderId,
        prefill: {
          name: orderRes.prefill?.name || user?.name || '',
          email: orderRes.prefill?.email || user?.email || '',
          contact: orderRes.prefill?.contact,
        },
        themeColor: '#326d75',
        onBeforeOpen: () => {
          setRenewing(false);
        },
        onDismiss: () => {
          renewLockRef.current = false;
          setRenewing(false);
          setToastMessage('Subscription payment cancelled.');
          if (activeOrderId) {
            subscriptionService
              .cancelRenewalOrder({
                razorpay_order_id: activeOrderId,
                code: 'CHECKOUT_DISMISSED',
                reason: 'Owner dismissed subscription renewal checkout.',
              })
              .catch(() => {});
          }
        },
        onSuccess: async (resp) => {
          try {
            const verifyRes = await subscriptionService.verifyRenewalPayment({
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            if (verifyRes?.subscription) {
              setSubscription(verifyRes.subscription);
            }
            setRenewModalOpen(false);
            setToastMessage('Subscription renewed and activated!');
            await refreshUser();
            await fetchData();
          } catch (verifyErr: any) {
            setToastMessage(
              verifyErr?.response?.data?.error || verifyErr?.message || 'Renewal verification failed.'
            );
          } finally {
            setRenewing(false);
            renewLockRef.current = false;
          }
        },
        onFailure: (failResp) => {
          const desc = failResp.description || 'Payment failed.';
          if (activeOrderId) {
            subscriptionService
              .cancelRenewalOrder({
                razorpay_order_id: activeOrderId,
                razorpay_payment_id: failResp.payment_id,
                code: failResp.code || 'PAYMENT_FAILED',
                reason: desc,
              })
              .catch(() => {});
          }
          setToastMessage(`Payment Failed: ${desc}`);
          setRenewing(false);
          renewLockRef.current = false;
        },
      });
    } catch (err: any) {
      setToastMessage(err?.response?.data?.error || err?.message || 'Unable to start renewal payment.');
      setRenewing(false);
      renewLockRef.current = false;
    }
  };

  const selectedRenewalPlan =
    availablePlans.find((p) => p.planId === renewPlanId) ||
    availablePlans[0] || {
      planId: subscription?.planId || 'starter',
      name: subscription?.planName || 'Starter Plan',
      priceMonthly: subscription?.priceMonthly || 999,
      priceYearly: subscription?.priceYearly || 9999,
    };
  const selectedRenewalAmount =
    renewCycle === 'yearly'
      ? Number(selectedRenewalPlan.priceYearly)
      : Number(selectedRenewalPlan.priceMonthly);

  const history = useHistory();

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/admin/dashboard" />
          </IonButtons>
          <IonTitle>Admin Profile</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => setEditModalOpen(true)}>
              <IonIcon icon={createOutline} slot="start" />
              Edit
            </IonButton>
            <IonButton
              onClick={() => setShowLogoutAlert(true)}
              aria-label="Log out"
            >
              <IonIcon icon={logOutOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding" style={{ '--background': '#090c12' }}>
        {/* Profile Card */}
        <IonCard style={{ margin: '0 0 16px 0', background: '#111723', border: '1px solid rgba(255, 255, 255, 0.08)', textAlign: 'center' }}>
          <IonCardContent style={{ padding: '24px 16px' }}>
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'rgba(163, 230, 53, 0.15)',
                border: '2px solid #a3e635',
                color: '#a3e635',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '44px',
                marginBottom: '12px',
              }}
            >
              <IonIcon icon={personCircleOutline} />
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#ffffff', margin: '0 0 4px 0' }}>
              {user?.name || 'Super Admin'}
            </h2>
            <p style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#94a3b8' }}>
              PG Property Owner & Administrator
            </p>
            <IonBadge color="primary" style={{ padding: '4px 10px', fontSize: '12px' }}>
              SYSTEM ADMINISTRATOR
            </IonBadge>

            <div style={{ marginTop: '16px' }}>
              <IonButton size="small" fill="outline" onClick={() => setEditModalOpen(true)}>
                <IonIcon icon={createOutline} slot="start" />
                Edit Account Info
              </IonButton>
            </div>
          </IonCardContent>
        </IonCard>

        {/* Administrator Details */}
        <IonCard style={{ margin: '0 0 16px 0', background: '#111723', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <IonCardContent style={{ padding: '16px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#ffffff', margin: '0 0 12px 0' }}>
              Admin Account Info
            </h3>
            <IonList lines="full">
              <IonItem>
                <IonIcon icon={mailOutline} slot="start" color="primary" />
                <IonLabel>
                  <p style={{ fontSize: '11px', color: '#64748b' }}>Login Email</p>
                  <h4 style={{ fontWeight: '600' }}>{user?.email || 'admin@pgapp.com'}</h4>
                </IonLabel>
              </IonItem>

              <IonItem>
                <IonIcon icon={callOutline} slot="start" color="primary" />
                <IonLabel>
                  <p style={{ fontSize: '11px', color: '#64748b' }}>Contact Phone</p>
                  <h4 style={{ fontWeight: '600' }}>{editForm.phone || '9876543210'}</h4>
                </IonLabel>
              </IonItem>

              <IonItem>
                <IonIcon icon={shieldCheckmarkOutline} slot="start" color="primary" />
                <IonLabel>
                  <p style={{ fontSize: '11px', color: '#64748b' }}>System Role</p>
                  <h4 style={{ fontWeight: '600' }}>Full Management Permissions</h4>
                  <small style={{ color: '#64748b' }}>Properties, Rooms, Rent, Approvals & Reports</small>
                </IonLabel>
              </IonItem>
            </IonList>
          </IonCardContent>
        </IonCard>

        {/* Subscription Plan & Renewal Card */}
        {subscription && (
          <IonCard
            style={{
              margin: '0 0 16px 0',
              background: '#ffffff',
              border: subscription.isExpired
                ? '2px solid #dc2626'
                : subscription.isExpiringSoon
                ? '2px solid #d97706'
                : '1.5px solid #326d75',
              borderRadius: '16px',
            }}
          >
            <IonCardContent style={{ padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                    MY SUBSCRIPTION PLAN
                  </span>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', margin: '4px 0 2px' }}>
                    {subscription.planName}
                  </h3>
                  <div style={{ fontSize: '12px', color: '#475569' }}>
                    {subscription.billingCycle === 'yearly' ? 'Annual Billing' : 'Monthly Billing'} • ₹
                    {(subscription.renewalPrice || 0).toLocaleString('en-IN')} / {subscription.billingCycle === 'yearly' ? 'yr' : 'mo'}
                  </div>
                </div>
                <IonBadge
                  color={
                    subscription.isExpired
                      ? 'danger'
                      : subscription.isExpiringSoon
                      ? 'warning'
                      : subscription.status === 'active'
                      ? 'success'
                      : 'primary'
                  }
                  style={{ padding: '5px 10px', fontSize: '11px', fontWeight: 800 }}
                >
                  {subscription.isExpired
                    ? 'EXPIRED'
                    : subscription.isExpiringSoon
                    ? 'EXPIRING SOON'
                    : String(subscription.status || 'ACTIVE').toUpperCase()}
                </IonBadge>
              </div>

              {(subscription.isExpired || subscription.isExpiringSoon) && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                    background: subscription.isExpired ? '#fef2f2' : '#fffbeb',
                    border: subscription.isExpired ? '1px solid #fecaca' : '1px solid #fde68a',
                    color: subscription.isExpired ? '#991b1b' : '#92400e',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    marginBottom: '12px',
                    fontSize: '12px',
                  }}
                >
                  <IonIcon icon={alertCircleOutline} style={{ fontSize: '18px', flexShrink: 0, marginTop: '1px' }} />
                  <span>
                    {subscription.isExpired
                      ? `Your subscription expired ${Math.abs(subscription.daysRemaining || 0)} day(s) ago. Renew now to keep uninterrupted access.`
                      : subscription.daysRemaining === 0
                      ? 'Your subscription expires TODAY. Renew now to continue your plan seamlessly.'
                      : `Your subscription expires in ${subscription.daysRemaining} day(s) (< 7 days remaining). Continue your plan now so nothing gets interrupted.`}
                  </span>
                </div>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '10px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '12px',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <div style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    Valid Until
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <IonIcon icon={calendarOutline} style={{ color: '#326d75' }} />
                    {subscription.subscriptionEndDate
                      ? new Date(subscription.subscriptionEndDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'N/A'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    Days Remaining
                  </div>
                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: 800,
                      color: subscription.isExpired
                        ? '#dc2626'
                        : subscription.isExpiringSoon
                        ? '#d97706'
                        : '#0f766e',
                      marginTop: '2px',
                    }}
                  >
                    {subscription.daysRemaining === null
                      ? 'Active'
                      : subscription.daysRemaining < 0
                      ? `Expired (${Math.abs(subscription.daysRemaining)}d ago)`
                      : subscription.daysRemaining === 0
                      ? 'Expires today'
                      : `${subscription.daysRemaining} days left`}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    Plan Capacity
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#334155', marginTop: '2px' }}>
                    Up to {subscription.maxProperties} PG • {subscription.maxRooms} Rooms
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    Started On
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#334155', marginTop: '2px' }}>
                    {subscription.subscriptionStartDate
                      ? new Date(subscription.subscriptionStartDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'N/A'}
                  </div>
                </div>
              </div>

              {Array.isArray(subscription.features) && subscription.features.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
                  {subscription.features.map((feat: string) => (
                    <span
                      key={feat}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '11px',
                        background: '#f0fdfa',
                        color: '#115e59',
                        padding: '3px 8px',
                        borderRadius: '999px',
                        border: '1px solid #ccfbf1',
                      }}
                    >
                      <IonIcon icon={checkmarkCircleOutline} /> {feat}
                    </span>
                  ))}
                </div>
              )}

              <IonButton
                expand="block"
                disabled={renewing}
                style={{
                  '--background': subscription.isExpired || subscription.isExpiringSoon ? '#d97706' : '#326d75',
                  fontWeight: 800,
                  height: '44px',
                }}
                onClick={() => setRenewModalOpen(true)}
              >
                {subscription.isExpired ? 'Renew Subscription Now' : 'Continue / Renew Plan via Razorpay'}
                <IonIcon icon={arrowForwardOutline} slot="end" />
              </IonButton>

              {Array.isArray(subscription.recentPayments) && subscription.recentPayments.length > 0 && (
                <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#64748b', marginBottom: '8px', textTransform: 'uppercase' }}>
                    Recent Subscription Payments
                  </div>
                  {subscription.recentPayments.slice(0, 3).map((tx: any) => (
                    <div
                      key={tx._id || tx.razorpayOrderId}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '12px',
                        padding: '6px 0',
                        borderBottom: '1px dashed #e2e8f0',
                      }}
                    >
                      <div>
                        <strong style={{ color: '#0f172a' }}>₹{Number(tx.amount || 0).toLocaleString('en-IN')}</strong>{' '}
                        <span style={{ color: '#64748b' }}>({String(tx.planType || '').toUpperCase()})</span>
                        <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                          {tx.razorpayPaymentId || tx.razorpayOrderId}
                        </div>
                      </div>
                      <IonBadge color={tx.status === 'SUCCESS' ? 'success' : tx.status === 'FAILED' ? 'danger' : 'medium'}>
                        {tx.status}
                      </IonBadge>
                    </div>
                  ))}
                </div>
              )}
            </IonCardContent>
          </IonCard>
        )}

        {/* Managed Properties */}
        <IonCard style={{ margin: '0 0 16px 0', border: '1px solid #e2e8f0' }}>
          <IonCardContent style={{ padding: '16px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a', margin: '0 0 12px 0' }}>
              Managed PG Properties ({properties.length})
            </h3>
            <IonList lines="full">
              {properties.map((p) => (
                <IonItem key={p._id}>
                  <IonIcon icon={businessOutline} slot="start" color="secondary" />
                  <IonLabel>
                    <h4 style={{ fontWeight: '700' }}>{p.name}</h4>
                    <p style={{ color: '#475569', fontSize: '12px' }}>
                      {p.city}, {p.state} • Contact: {p.contactPerson} ({p.contactNumber})
                    </p>
                  </IonLabel>
                </IonItem>
              ))}
            </IonList>
          </IonCardContent>
        </IonCard>

        {/* Payment & Settings Configuration */}
        <IonCard style={{ margin: '0 0 16px 0', border: '1px solid #e2e8f0' }}>
          <IonCardContent style={{ padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                PG Banking & Account Setup
              </h3>
              <IonButton size="small" fill="outline" onClick={() => setBankingModalOpen(true)}>
                <IonIcon icon={walletOutline} slot="start" />
                Manage Banking
              </IonButton>
            </div>
            <IonList lines="full">
              <IonItem>
                <IonLabel>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <p style={{ fontSize: '11px', color: '#64748b', margin: 0 }}>Official UPI ID</p>
                    <IonBadge
                      color={
                        ownerUpiDetails?.verificationStatus === 'VERIFIED'
                          ? 'success'
                          : ownerUpiDetails?.verificationStatus === 'FORMAT_VALIDATED'
                          ? 'primary'
                          : 'medium'
                      }
                      style={{ fontSize: '10px' }}
                    >
                      {ownerUpiDetails?.verificationStatus === 'VERIFIED'
                        ? 'VERIFIED'
                        : ownerUpiDetails?.verificationStatus === 'FORMAT_VALIDATED'
                        ? 'FORMAT VALIDATED'
                        : 'UNVERIFIED'}
                    </IonBadge>
                  </div>
                  <h4 style={{ fontWeight: '700', color: '#326d75', marginTop: '4px' }}>
                    {ownerUpiDetails?.upiId || (appSettings?.upiId && appSettings.upiId !== 'pgpay@upi' ? appSettings.upiId : 'Not configured yet')}
                  </h4>
                  <small style={{ color: '#64748b' }}>
                    Account Holder: {ownerUpiDetails?.accountHolderName || appSettings?.bankDetails?.accountName || user?.name || 'Not set'}
                  </small>
                </IonLabel>
              </IonItem>
              <IonItem>
                <IonLabel>
                  <p style={{ fontSize: '11px', color: '#64748b' }}>Bank Account</p>
                  <h4 style={{ fontWeight: '600' }}>
                    {appSettings?.bankDetails?.bankName ? `${appSettings.bankDetails.bankName} - ${appSettings.bankDetails.accountNumber}` : 'No bank account added'}
                  </h4>
                  <small style={{ color: '#64748b' }}>
                    A/C Name: {appSettings?.bankDetails?.accountName || 'N/A'} • IFSC: {appSettings?.bankDetails?.ifscCode || 'N/A'}
                  </small>
                </IonLabel>
              </IonItem>
            </IonList>
          </IonCardContent>
        </IonCard>

        {/* Light Billing Management Card */}
        <IonCard style={{ margin: '0 0 16px 0', border: '1px solid #e2e8f0' }}>
          <IonCardContent style={{ padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                Electricity & Light Billing
              </h3>
              <IonButton size="small" fill="outline" color="secondary" onClick={() => setLightBillingModalOpen(true)}>
                <IonIcon icon={flashOutline} slot="start" />
                Manage Light Bill
              </IonButton>
            </div>
            <IonList lines="full">
              <IonItem>
                <IonLabel>
                  <p style={{ fontSize: '11px', color: '#64748b' }}>Light Bill Status</p>
                  <h4 style={{ fontWeight: '700', color: appSettings?.chargeElectricitySeparately ? '#eab308' : '#10b981' }}>
                    {appSettings?.chargeElectricitySeparately ? '⚡ Charged Extra to Tenants' : '✓ Included in Rent'}
                  </h4>
                </IonLabel>
              </IonItem>
              {appSettings?.chargeElectricitySeparately && (
                <IonItem>
                  <IonLabel>
                    <p style={{ fontSize: '11px', color: '#64748b' }}>Billing Structure</p>
                    <h4 style={{ fontWeight: '600' }}>
                      {appSettings?.electricityBillingType === 'per_unit'
                        ? `Metered: ₹${appSettings?.electricityRatePerUnit || 10} / unit`
                        : `Fixed: ₹${appSettings?.electricityFixedMonthly || 500} / tenant / month`}
                    </h4>
                  </IonLabel>
                </IonItem>
              )}
            </IonList>
          </IonCardContent>
        </IonCard>

        {/* Plan Discounts Configuration Card */}
        <IonCard style={{ margin: '0 0 16px 0', border: '1px solid #e2e8f0' }}>
          <IonCardContent style={{ padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                Quarterly & Yearly Discounts
              </h3>
              <IonButton size="small" fill="outline" color="tertiary" onClick={() => setPlanDiscountModalOpen(true)}>
                Manage Discounts
              </IonButton>
            </div>
            <IonList lines="full">
              <IonItem>
                <IonLabel>
                  <p style={{ fontSize: '11px', color: '#64748b' }}>Discounts Allowed by Admin</p>
                  <h4 style={{ fontWeight: '700', color: appSettings?.planDiscounts?.enablePlanDiscounts ? '#10b981' : '#64748b' }}>
                    {appSettings?.planDiscounts?.enablePlanDiscounts ? '✓ Enabled (Discount Applied to Plans)' : '✗ Disabled (Tenants Pay Standard Duration)'}
                  </h4>
                </IonLabel>
              </IonItem>
              {appSettings?.planDiscounts?.enablePlanDiscounts && (
                <IonItem>
                  <IonLabel>
                    <p style={{ fontSize: '11px', color: '#64748b' }}>Discount Rates</p>
                    <h4 style={{ fontWeight: '600' }}>
                      Quarterly (6m): {appSettings?.planDiscounts?.quarterlyDiscountPercent || 0}% • Yearly (12m): {appSettings?.planDiscounts?.yearlyDiscountPercent || 0}%
                    </h4>
                  </IonLabel>
                </IonItem>
              )}
            </IonList>
          </IonCardContent>
        </IonCard>

        {/* Prominent Log Out Button */}
        <div style={{ margin: '24px 0 calc(96px + env(safe-area-inset-bottom, 0px)) 0' }}>
          <IonButton
            expand="block"
            color="danger"
            style={{ height: '48px', fontSize: '16px', fontWeight: '700', '--border-radius': '14px' }}
            onClick={() => setShowLogoutAlert(true)}
          >
            <IonIcon icon={logOutOutline} slot="start" />
            Log Out from Admin Portal
          </IonButton>
        </div>

        {/* Edit Profile Modal */}
        <IonModal isOpen={editModalOpen} onDidDismiss={() => setEditModalOpen(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>Edit Admin Profile</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setEditModalOpen(false)} style={{ color: '#ffffff', fontWeight: 800 }}>
                  <IonIcon icon={closeOutline} slot="start" style={{ fontSize: '20px' }} />
                  Cancel
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <form onSubmit={handleSaveProfile}>
              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '16px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>Admin Full Name *</IonLabel>
                <IonInput
                  required
                  value={editForm.name}
                  onIonChange={(e) => setEditForm({ ...editForm, name: e.detail.value! })}
                />
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '16px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>Contact Phone *</IonLabel>
                <IonInput
                  type="tel"
                  required
                  value={editForm.phone}
                  onIonChange={(e) => setEditForm({ ...editForm, phone: e.detail.value! })}
                />
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '24px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>
                  New Password (leave blank to keep current)
                </IonLabel>
                <IonInput
                  type="password"
                  placeholder="••••••••"
                  value={editForm.password}
                  onIonChange={(e) => setEditForm({ ...editForm, password: e.detail.value! })}
                />
              </IonItem>

              <IonButton expand="block" type="submit" color="primary" style={{ height: '48px' }}>
                Save Profile Changes
              </IonButton>
            </form>
          </IonContent>
        </IonModal>

        {/* Manage Banking Modal */}
        <IonModal isOpen={bankingModalOpen} onDidDismiss={() => setBankingModalOpen(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>Manage Bank Account & UPI</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setBankingModalOpen(false)} style={{ color: '#ffffff', fontWeight: 800 }}>
                  <IonIcon icon={closeOutline} slot="start" style={{ fontSize: '20px' }} />
                  Cancel
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <form onSubmit={handleSaveBanking}>
              <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
                Tenants initiate future UPI rent payments to this UPI ID. Format validation checks syntax only; existing historical payment snapshots are preserved.
              </p>

              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '14px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>Official UPI ID (e.g. yourpg@okhdfcbank)</IonLabel>
                <IonInput
                  placeholder="yourname@okaxis"
                  value={bankingForm.upiId}
                  onIonChange={(e) => setBankingForm({ ...bankingForm, upiId: e.detail.value! })}
                />
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '14px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>UPI Account Holder Name</IonLabel>
                <IonInput
                  placeholder="e.g. PG Owner or Property Name"
                  value={bankingForm.accountName}
                  onIonChange={(e) => setBankingForm({ ...bankingForm, accountName: e.detail.value! })}
                />
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '14px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>Bank Name</IonLabel>
                <IonInput
                  placeholder="e.g. HDFC Bank / SBI / ICICI"
                  value={bankingForm.bankName}
                  onIonChange={(e) => setBankingForm({ ...bankingForm, bankName: e.detail.value! })}
                />
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '14px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>Bank Account Number</IonLabel>
                <IonInput
                  type="text"
                  placeholder="e.g. 50200012345678"
                  value={bankingForm.accountNumber}
                  onIonChange={(e) => setBankingForm({ ...bankingForm, accountNumber: e.detail.value! })}
                />
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '24px' }}>
                <IonLabel position="stacked" style={{ fontWeight: '600' }}>Bank IFSC Code</IonLabel>
                <IonInput
                  placeholder="e.g. HDFC0001234"
                  value={bankingForm.ifscCode}
                  onIonChange={(e) => setBankingForm({ ...bankingForm, ifscCode: e.detail.value! })}
                />
              </IonItem>

              <IonButton expand="block" type="submit" color="primary" style={{ height: '48px', fontWeight: 700 }}>
                Save Banking Details
              </IonButton>
            </form>
          </IonContent>
        </IonModal>

        {/* Manage Light Billing Modal */}
        <IonModal isOpen={lightBillingModalOpen} onDidDismiss={() => setLightBillingModalOpen(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>Manage Light Billing</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setLightBillingModalOpen(false)} style={{ color: '#ffffff', fontWeight: 800 }}>
                  <IonIcon icon={closeOutline} slot="start" style={{ fontSize: '20px' }} />
                  Cancel
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <form onSubmit={handleSaveLightBilling}>
              <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ fontSize: '14px', color: '#0f172a', display: 'block' }}>Charge Light Bill Separately?</strong>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>Collect electricity surcharge extra from tenants</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={lightBillingForm.chargeElectricitySeparately}
                    onChange={(e) => setLightBillingForm({ ...lightBillingForm, chargeElectricitySeparately: e.target.checked })}
                    style={{ width: '20px', height: '20px', accentColor: '#326d75', cursor: 'pointer' }}
                  />
                </div>
              </div>

              {lightBillingForm.chargeElectricitySeparately && (
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '8px' }}>
                    Billing Calculation Method
                  </label>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                    <IonButton
                      fill={lightBillingForm.electricityBillingType === 'per_unit' ? 'solid' : 'outline'}
                      color="primary"
                      style={{ flex: 1 }}
                      onClick={() => setLightBillingForm({ ...lightBillingForm, electricityBillingType: 'per_unit' })}
                    >
                      Metered (Per Unit)
                    </IonButton>
                    <IonButton
                      fill={lightBillingForm.electricityBillingType === 'fixed_monthly' ? 'solid' : 'outline'}
                      color="primary"
                      style={{ flex: 1 }}
                      onClick={() => setLightBillingForm({ ...lightBillingForm, electricityBillingType: 'fixed_monthly' })}
                    >
                      Fixed Monthly
                    </IonButton>
                  </div>

                  {lightBillingForm.electricityBillingType === 'per_unit' ? (
                    <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '24px' }}>
                      <IonLabel position="stacked" style={{ fontWeight: '600' }}>Rate Per Electricity Unit (₹/kWh)</IonLabel>
                      <IonInput
                        type="number"
                        placeholder="10"
                        value={lightBillingForm.electricityRatePerUnit}
                        onIonChange={(e) => setLightBillingForm({ ...lightBillingForm, electricityRatePerUnit: Number(e.detail.value) })}
                      />
                    </IonItem>
                  ) : (
                    <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '24px' }}>
                      <IonLabel position="stacked" style={{ fontWeight: '600' }}>Fixed Monthly Charge Per Tenant (₹)</IonLabel>
                      <IonInput
                        type="number"
                        placeholder="500"
                        value={lightBillingForm.electricityFixedMonthly}
                        onIonChange={(e) => setLightBillingForm({ ...lightBillingForm, electricityFixedMonthly: Number(e.detail.value) })}
                      />
                    </IonItem>
                  )}
                </div>
              )}

              <IonButton expand="block" type="submit" color="primary" style={{ height: '48px', fontWeight: 700 }}>
                Save Light Bill Settings
              </IonButton>
            </form>
          </IonContent>
        </IonModal>

        {/* Plan Discount Settings Modal */}
        <IonModal isOpen={planDiscountModalOpen} onDidDismiss={() => setPlanDiscountModalOpen(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>Payment Plan Discounts</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setPlanDiscountModalOpen(false)}>Close</IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <form onSubmit={handleSaveDiscounts}>
              <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
                Discounts are optional. If enabled, tenants who select Quarterly (6 months) or Yearly (12 months) payment plans will receive the discount configured below. If disabled, tenants pay the full standard room rent for the entire duration.
              </p>

              <IonItem lines="none" style={{ '--padding-start': '0', marginBottom: '16px' }}>
                <IonLabel style={{ fontWeight: 700 }}>Allow Plan Discounts</IonLabel>
                <input
                  type="checkbox"
                  checked={discountForm.enablePlanDiscounts}
                  onChange={(e) => setDiscountForm({ ...discountForm, enablePlanDiscounts: e.target.checked })}
                  style={{ width: '22px', height: '22px', accentColor: '#326d75', cursor: 'pointer' }}
                />
              </IonItem>

              {discountForm.enablePlanDiscounts && (
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
                  <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '16px' }}>
                    <IonLabel position="stacked" style={{ fontWeight: '600' }}>Quarterly (6 Months) Discount %</IonLabel>
                    <IonInput
                      type="number"
                      placeholder="5"
                      value={discountForm.quarterlyDiscountPercent}
                      onIonChange={(e) => setDiscountForm({ ...discountForm, quarterlyDiscountPercent: Number(e.detail.value) })}
                    />
                  </IonItem>

                  <IonItem lines="inset" style={{ '--padding-start': '0', marginBottom: '8px' }}>
                    <IonLabel position="stacked" style={{ fontWeight: '600' }}>Yearly (12 Months) Discount %</IonLabel>
                    <IonInput
                      type="number"
                      placeholder="10"
                      value={discountForm.yearlyDiscountPercent}
                      onIonChange={(e) => setDiscountForm({ ...discountForm, yearlyDiscountPercent: Number(e.detail.value) })}
                    />
                  </IonItem>
                </div>
              )}

              <IonButton expand="block" type="submit" color="primary" style={{ height: '48px', fontWeight: 700 }}>
                Save Discount Settings
              </IonButton>
            </form>
          </IonContent>
        </IonModal>

        {/* Subscription Renewal Modal */}
        <IonModal isOpen={renewModalOpen} onDidDismiss={() => !renewing && setRenewModalOpen(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>Continue / Renew Plan</IonTitle>
              <IonButtons slot="end">
                <IonButton disabled={renewing} onClick={() => setRenewModalOpen(false)}>
                  <IonIcon icon={closeOutline} />
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <div style={{ marginBottom: '14px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '8px' }}>
                Billing Cycle
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <IonButton
                  expand="block"
                  style={{ flex: 1, '--background': renewCycle === 'monthly' ? '#326d75' : undefined, '--border-color': '#326d75', '--color': renewCycle === 'monthly' ? '#fff' : '#326d75' }}
                  fill={renewCycle === 'monthly' ? 'solid' : 'outline'}
                  onClick={() => setRenewCycle('monthly')}
                >
                  Monthly
                </IonButton>
                <IonButton
                  expand="block"
                  style={{ flex: 1, '--background': renewCycle === 'yearly' ? '#326d75' : undefined, '--border-color': '#326d75', '--color': renewCycle === 'yearly' ? '#fff' : '#326d75' }}
                  fill={renewCycle === 'yearly' ? 'solid' : 'outline'}
                  onClick={() => setRenewCycle('yearly')}
                >
                  Yearly (Save ~17%)
                </IonButton>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '8px' }}>
                Select Plan to Continue
              </div>
              {(availablePlans.length > 0
                ? availablePlans
                : [
                    { planId: 'test', name: 'Test Plan (₹1)', priceMonthly: 1, priceYearly: 1, maxRooms: 5, maxProperties: 1 },
                    { planId: 'starter', name: 'Starter Plan', priceMonthly: 999, priceYearly: 9999, maxRooms: 15, maxProperties: 1 },
                    { planId: 'growth', name: 'Growth Plan', priceMonthly: 1999, priceYearly: 19999, maxRooms: 50, maxProperties: 3 },
                    { planId: 'pro', name: 'Pro Enterprise', priceMonthly: 3499, priceYearly: 34999, maxRooms: 200, maxProperties: 10 },
                  ]
              ).map((p: any) => {
                const selected = renewPlanId === p.planId;
                const price = renewCycle === 'yearly' ? p.priceYearly : p.priceMonthly;
                return (
                  <div
                    key={p.planId}
                    onClick={() => setRenewPlanId(p.planId)}
                    style={{
                      border: selected ? '2px solid #326d75' : '1px solid #cbd5e1',
                      background: selected ? '#f0fdfa' : '#ffffff',
                      borderRadius: '12px',
                      padding: '12px 14px',
                      marginBottom: '10px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '14px', color: '#0f172a' }}>{p.name}</strong>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        Up to {p.maxProperties} PG • {p.maxRooms} Rooms
                      </div>
                    </div>
                    <strong style={{ fontSize: '15px', color: '#326d75' }}>
                      ₹{Number(price).toLocaleString('en-IN')}
                    </strong>
                  </div>
                );
              })}
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', marginBottom: '16px', fontSize: '12px', color: '#475569' }}>
              Your renewed validity extends cleanly from your current expiry date (remaining days are preserved).
            </div>

            <IonButton
              expand="block"
              disabled={renewing}
              style={{ '--background': '#326d75', height: '48px', fontWeight: 800 }}
              onClick={handleRenewSubscription}
            >
              {renewing ? 'Opening Razorpay...' : `Proceed to Pay ₹${selectedRenewalAmount.toLocaleString('en-IN')}`}
            </IonButton>
          </IonContent>
        </IonModal>

        {/* Confirmation Alert */}
        <IonAlert
          isOpen={showLogoutAlert}
          onDidDismiss={() => setShowLogoutAlert(false)}
          header="Confirm Log Out"
          message="Are you sure you want to log out of the Admin Management System?"
          buttons={[
            {
              text: 'Cancel',
              role: 'cancel',
            },
            {
              text: 'Log Out',
              role: 'destructive',
              handler: handleLogout,
            },
          ]}
        />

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

export default AdminProfilePage;
