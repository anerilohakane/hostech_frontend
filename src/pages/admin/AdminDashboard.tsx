import React, { useEffect, useState } from 'react';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonRefresher,
  IonRefresherContent, IonButton, IonIcon, IonCard, IonCardContent,
  IonSelect, IonSelectOption, IonButtons, useIonViewWillEnter,
} from '@ionic/react';
import {
  bedOutline, logOutOutline, cashOutline, alertCircleOutline,
  checkmarkCircleOutline, arrowForwardOutline, walletOutline,
  moonOutline, chatbubbleEllipsesOutline, barChartOutline,
} from 'ionicons/icons';
import NotificationBellButton from '../../components/NotificationBellButton';
import { reportService, propertyService, subscriptionService, notificationService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import { useHistory } from 'react-router-dom';
import './AdminDashboard.css';

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [properties, setProperties] = useState<any[]>([]);
  const { user, logout } = useAuth();
  const [selectedProperty, setSelectedProperty] = useState<string>(user?.propertyId || '');
  const [subscription, setSubscription] = useState<any>(null);
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const history = useHistory();

  const loadData = async (explicitPropertyId?: string) => {
    try {
      const propsRes = await propertyService.getAll();
      setProperties(propsRes);

      const candidateId = explicitPropertyId !== undefined ? explicitPropertyId : selectedProperty;
      const ownedProperty =
        propsRes.find((p: any) => p._id === candidateId) ||
        propsRes.find((p: any) => p._id === user?.propertyId) ||
        propsRes[0];
      const activePropertyId = ownedProperty?._id || '';

      if (activePropertyId && activePropertyId !== selectedProperty) {
        setSelectedProperty(activePropertyId);
      }

      const [statsRes, subRes, notifRes] = await Promise.all([
        reportService.getDashboardStats(activePropertyId || undefined),
        subscriptionService.getMySubscription().catch(() => null),
        notificationService.getAll().catch(() => null),
      ]);
      setStats(statsRes);
      if (subRes?.subscription) setSubscription(subRes.subscription);
      if (notifRes) setUnreadNotifications(Number(notifRes.unreadCount || 0));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData(selectedProperty || undefined);
  }, [selectedProperty]);

  useIonViewWillEnter(() => {
    notificationService
      .getAll()
      .then((res) => {
        if (res) setUnreadNotifications(Number(res.unreadCount || 0));
      })
      .catch(() => {});
  });
  const doRefresh = async (event: CustomEvent) => {
    await loadData(selectedProperty || undefined);
    event.detail.complete();
  };
  const activeProperty = properties.find((p) => p._id === selectedProperty) || properties[0];
  const cards = stats?.summaryCards || {};
  const occupancy = cards.totalBeds ? Math.round(((cards.occupiedBeds || 0) / cards.totalBeds) * 100) : 0;
  const money = (amount: number | undefined) => `₹${(amount ?? 0).toLocaleString('en-IN')}`;
  const canAccessFinance =
    user?.role === 'admin' ||
    (user?.role === 'staff' &&
      (user.permissions || []).some((p) =>
        ['all', 'finance', 'expenses', 'expenses:view', 'expenses:manage', 'payments'].includes(p)
      ));

  return (
    <IonPage className="admin-dashboard">
      <IonHeader>
        <IonToolbar className="dashboard-toolbar">
          <div className="dashboard-brand">
            <div className="brand-wordmark"><strong>Host<span>Tech</span></strong></div>
          </div>
          <IonButtons slot="end">
            <NotificationBellButton
              count={unreadNotifications}
              onClick={() => history.push('/admin/notifications')}
            />
            <IonButton fill="clear" onClick={() => { logout(); history.replace('/login'); }} aria-label="Log out">
              <IonIcon icon={logOutOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="dashboard-content">
        <IonRefresher slot="fixed" onIonRefresh={doRefresh}><IonRefresherContent /></IonRefresher>
        <main className="dashboard-main">
          {subscription && (subscription.isExpired || subscription.isExpiringSoon) && (
            <div
              style={{
                background: subscription.isExpired ? '#fef2f2' : '#fffbeb',
                border: subscription.isExpired ? '1.5px solid #fca5a5' : '1.5px solid #fcd34d',
                borderRadius: '14px',
                padding: '12px 14px',
                marginBottom: '14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <div style={{ fontSize: '12px', color: subscription.isExpired ? '#991b1b' : '#92400e' }}>
                <strong style={{ display: 'block', fontSize: '13px' }}>
                  {subscription.isExpired
                    ? `${subscription.planName} Expired`
                    : subscription.daysRemaining === 0
                    ? `${subscription.planNxxxame} Expires Today`
                    : `${subscription.planName} Expiring in ${subscription.daysRemaining} Day(s)`}
                </strong>
                <span>Continue your subscription plan to avoid interruption.</span>
              </div>
              <IonButton
                size="small"
                color={subscription.isExpired ? 'danger' : 'warning'}
                onClick={() => history.push('/admin/profile')}
              >
                Renew Plan
              </IonButton>
            </div>
          )}

          <section className="dashboard-hero">
            <div className="hero-topline">
              <div>
                <span className="eyebrow">YOUR PORTFOLIO</span>
                <h1>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0] || 'there'}</h1>
                <p>{stats?.currentMonth || 'This month'} at a glance</p>
              </div>
              <div className="property-picker">
                {properties.length > 1 ? (
                  <IonSelect
                    interface="popover"
                    value={activeProperty?._id || selectedProperty}
                    placeholder={activeProperty?.name || 'My PG Property'}
                    onIonChange={(e) => setSelectedProperty(e.detail.value)}
                    aria-label="Select property"
                  >
                    {properties.map((property) => (
                      <IonSelectOption key={property._id} value={property._id}>
                        {property.name}
                      </IonSelectOption>
                    ))}
                  </IonSelect>
                ) : (
                  <div className="property-badge-single" title={activeProperty?.name || 'My PG Property'}>
                    {activeProperty?.name || (loading ? 'Loading PG...' : 'My PG Property')}
                  </div>
                )}
              </div>
            </div>
            <div className="hero-stats">
              <div><span>Total beds</span><strong>{cards.totalBeds ?? 0}</strong></div>
              <div><span>Residents</span><strong>{cards.activeResidents ?? 0}</strong></div>
              <div><span>Occupancy</span><strong>{occupancy}%</strong></div>
            </div>
            <div className="occupancy-track"><span style={{ width: `${occupancy}%` }} /></div>
          </section>

          <div className="section-heading"><div><span className="eyebrow">AT A GLANCE</span><h2>Monthly overview</h2></div><span className="period-label">{stats?.currentMonth || 'This month'}</span></div>
          <section className="metric-grid" aria-label="Monthly overview">
            <IonCard className="metric-card"><IonCardContent>
              <div className="metric-top"><span>Rent collected</span><span className="metric-icon mint"><IonIcon icon={cashOutline} /></span></div>
              <strong>{money(cards.rentCollected)}</strong><small>of {money(cards.totalRentForMonth)} expected</small>
            </IonCardContent></IonCard>
            <IonCard className="metric-card"><IonCardContent>
              <div className="metric-top"><span>Overdue rent</span><span className="metric-icon coral"><IonIcon icon={alertCircleOutline} /></span></div>
              <strong className="coral-text">{money(cards.overdueRent)}</strong><small>Needs follow-up</small>
            </IonCardContent></IonCard>
            <IonCard className="metric-card"><IonCardContent>
              <div className="metric-top"><span>Available beds</span><span className="metric-icon blue"><IonIcon icon={bedOutline} /></span></div>
              <strong>{cards.vacantBeds ?? 0}<em> / {cards.totalBeds ?? 0}</em></strong><small>Ready to fill</small>
            </IonCardContent></IonCard>
            <IonCard className="metric-card"><IonCardContent>
              <div className="metric-top"><span>Pending payments</span><span className="metric-icon amber"><IonIcon icon={checkmarkCircleOutline} /></span></div>
              <strong>{cards.pendingPaymentVerification ?? 0}</strong><small>Awaiting review</small>
            </IonCardContent></IonCard>
          </section>

          {/* Payment Plan Distribution Section */}
          <div className="section-heading" style={{ marginTop: '20px' }}>
            <div>
              <span className="eyebrow">COLLECTION & DURATION</span>
              <h2>Tenant Payment Plans</h2>
            </div>
            <span className="period-label">Flexible Durations</span>
          </div>

          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '16px' }}>
            <div style={{ background: '#ffffff', borderRadius: '14px', padding: '12px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
              <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 800, textTransform: 'uppercase', display: 'block' }}>Monthly (1m)</span>
              <strong style={{ fontSize: '18px', color: '#0f172a', display: 'block', margin: '4px 0' }}>{cards.planBreakdown?.monthly ?? 0}</strong>
              <small style={{ color: '#16a34a', fontWeight: 700, fontSize: '11px' }}>{money(cards.planCollection?.monthly || 0)}</small>
            </div>
            <div style={{ background: '#f0fdfa', borderRadius: '14px', padding: '12px', border: '1.5px solid #0f766e', textAlign: 'center' }}>
              <span style={{ fontSize: '11px', color: '#0f766e', fontWeight: 800, textTransform: 'uppercase', display: 'block' }}>Quarterly (6m)</span>
              <strong style={{ fontSize: '18px', color: '#0f766e', display: 'block', margin: '4px 0' }}>{cards.planBreakdown?.quarterly ?? 0}</strong>
              <small style={{ color: '#0f766e', fontWeight: 700, fontSize: '11px' }}>{money(cards.planCollection?.quarterly || 0)}</small>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '14px', padding: '12px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
              <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 800, textTransform: 'uppercase', display: 'block' }}>Yearly (12m)</span>
              <strong style={{ fontSize: '18px', color: '#0f172a', display: 'block', margin: '4px 0' }}>{cards.planBreakdown?.yearly ?? 0}</strong>
              <small style={{ color: '#16a34a', fontWeight: 700, fontSize: '11px' }}>{money(cards.planCollection?.yearly || 0)}</small>
            </div>
          </section>

          <section className="quick-actions">
            <IonButton expand="block" onClick={() => history.push('/admin/residents')}>+ Add a resident</IonButton>
            <IonButton expand="block" fill="outline" onClick={() => history.push('/admin/payments')}>Review payments <span className="action-count">{cards.pendingPaymentVerification ?? 0}</span></IonButton>
          </section>

          <section className="dashboard-section" style={{ marginTop: '14px' }}>
            <div className="section-heading" style={{ marginTop: '6px' }}>
              <div>
                <span className="eyebrow">OPERATIONS</span>
                <h2>Quick Modules</h2>
              </div>
              <span className="period-label">Tap to open</span>
            </div>

            <div className="op-modules-stack">
              <button
                type="button"
                className="op-action-btn op-action-btn--wide"
                onClick={() => history.push('/admin/attendance')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                  <span className="metric-icon mint" style={{ width: '40px', height: '40px', fontSize: '18px' }}>
                    <IonIcon icon={moonOutline} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block', fontSize: '14px', color: '#1e293b' }}>
                      Night Attendance
                    </strong>
                    <span style={{ fontSize: '11.5px', color: '#64748b', display: 'block', marginTop: '2px' }}>
                      Mark attendance, finalize rolls & parent alerts
                    </span>
                  </div>
                </div>
                <span className="op-action-arrow">
                  Open <IonIcon icon={arrowForwardOutline} style={{ fontSize: '12px' }} />
                </span>
              </button>

              <div className="op-modules-grid">
                <button
                  type="button"
                  className="op-action-btn op-action-btn--tile"
                  onClick={() => history.push('/admin/complaints')}
                >
                  <div className="op-action-btn__top">
                    <span className="metric-icon coral" style={{ width: '36px', height: '36px', fontSize: '16px' }}>
                      <IonIcon icon={chatbubbleEllipsesOutline} />
                    </span>
                    <span className="op-action-arrow">
                      Open <IonIcon icon={arrowForwardOutline} style={{ fontSize: '11px' }} />
                    </span>
                  </div>
                  <div>
                    <strong style={{ display: 'block', fontSize: '13.5px', color: '#1e293b' }}>Issues</strong>
                    <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
                      Resident complaints
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="op-action-btn op-action-btn--tile"
                  onClick={() => history.push('/admin/reports')}
                >
                  <div className="op-action-btn__top">
                    <span className="metric-icon amber" style={{ width: '36px', height: '36px', fontSize: '16px' }}>
                      <IonIcon icon={barChartOutline} />
                    </span>
                    <span className="op-action-arrow">
                      Open <IonIcon icon={arrowForwardOutline} style={{ fontSize: '11px' }} />
                    </span>
                  </div>
                  <div>
                    <strong style={{ display: 'block', fontSize: '13.5px', color: '#1e293b' }}>Reports</strong>
                    <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
                      Collections & audit
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </section>

          {canAccessFinance && (
            <section className="dashboard-section" style={{ marginTop: '14px' }}>
              <div className="section-heading" style={{ marginTop: '6px' }}>
                <div>
                  <span className="eyebrow">FINANCE</span>
                  <h2>Expense Tracker</h2>
                </div>
                <span className="period-label">{stats?.currentMonth || 'This month'}</span>
              </div>

              <div className="op-modules-stack">
                <button
                  type="button"
                  className="op-action-btn op-action-btn--wide"
                  onClick={() => history.push('/admin/expenses')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <span className="metric-icon amber" style={{ width: '40px', height: '40px', fontSize: '18px' }}>
                      <IonIcon icon={walletOutline} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: 'block', fontSize: '14px', color: '#1e293b' }}>
                        Finance → Expense Tracker
                      </strong>
                      <span style={{ fontSize: '11.5px', color: '#64748b', display: 'block', marginTop: '2px' }}>
                        Staff payroll, service providers, utility bills, UPI & monthly reports
                      </span>
                    </div>
                  </div>
                  <span className="op-action-arrow">
                    Open <IonIcon icon={arrowForwardOutline} style={{ fontSize: '12px' }} />
                  </span>
                </button>

                <IonCard style={{ margin: 0, borderRadius: '16px', border: '1px solid #e5ebe7', background: '#ffffff', boxShadow: '0 4px 14px rgba(45,58,57,.05)' }}>
                  <IonCardContent style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 800, color: '#326d75', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        Financial Overview
                      </span>
                      <span style={{ fontSize: '10px', color: '#64748b' }}>
                        GST/Tax kept separate: {money(cards.gstTaxRecordsTotal)}
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
                      <div style={{ background: '#f8faf9', borderRadius: '10px', padding: '8px' }}>
                        <span style={{ display: 'block', fontSize: '9.5px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Rent Income</span>
                        <strong style={{ display: 'block', marginTop: '2px', fontSize: '13px', color: '#15803d' }}>
                          {money(cards.rentCollected)}
                        </strong>
                      </div>
                      <div style={{ background: '#f8faf9', borderRadius: '10px', padding: '8px' }}>
                        <span style={{ display: 'block', fontSize: '9.5px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Expenses</span>
                        <strong style={{ display: 'block', marginTop: '2px', fontSize: '13px', color: '#c2410c' }}>
                          {money(cards.totalRecordedExpenses)}
                        </strong>
                      </div>
                      <div style={{ background: '#f0f7f6', borderRadius: '10px', padding: '8px' }}>
                        <span style={{ display: 'block', fontSize: '9.5px', color: '#326d75', fontWeight: 700, textTransform: 'uppercase' }}>Op. Surplus</span>
                        <strong style={{ display: 'block', marginTop: '2px', fontSize: '13px', color: (cards.operatingSurplus ?? 0) >= 0 ? '#15803d' : '#c2410c' }}>
                          {money(cards.operatingSurplus)}
                        </strong>
                      </div>
                    </div>
                    <p style={{ margin: '7px 0 0', fontSize: '10px', color: '#64748b', lineHeight: 1.35 }}>
                      Operating Surplus = Rent Income − Recorded Expenses. Not final accounting profit or tax liability.
                    </p>
                  </IonCardContent>
                </IonCard>
              </div>
            </section>
          )}

          <section className="dashboard-section">
            <div className="section-heading"><div><span className="eyebrow">YOUR SPACE</span><h2>Spaces & amenities</h2></div><span className="swipe-hint">Swipe to explore</span></div>
            <div className="space-carousel">
              <article className="space-card" style={{ backgroundImage: "linear-gradient(180deg, transparent 20%, rgba(14,42,32,.78) 100%), url('/gaming-lounge.jpg')" }}><span>COMMUNITY</span><div><h3>Recreation lounge</h3><p>A place to unwind together</p></div></article>
              <article className="space-card" style={{ backgroundImage: "linear-gradient(180deg, transparent 20%, rgba(14,42,32,.78) 100%), url('/dining-area.jpg')" }}><span>DINING</span><div><h3>Dining area</h3><p>Shared meals, every day</p></div></article>
              <article className="space-card" style={{ backgroundImage: "linear-gradient(180deg, transparent 20%, rgba(14,42,32,.78) 100%), url('/bunk-lounge.jpg')" }}><span>RESIDENCE</span><div><h3>Resident spaces</h3><p>Comfortable places to recharge</p></div></article>
            </div>
          </section>

          <section className="dashboard-section payment-section">
            <div className="section-heading"><div><span className="eyebrow">LATEST ACTIVITY</span><h2>Payment proofs</h2></div><IonButton fill="clear" size="small" onClick={() => history.push('/admin/payments')}>See all <IonIcon icon={arrowForwardOutline} slot="end" /></IonButton></div>
            <IonCard className="payments-card"><IonCardContent>
              {stats?.recentPayments?.length ? stats.recentPayments.map((payment: any) => (
                <div className="payment-row" key={payment._id}>
                  <span className="payment-avatar"><IonIcon icon={walletOutline} /></span>
                  <div className="payment-person"><strong>{payment.residentId?.fullName || 'Resident'}</strong><span>{payment.paymentMethod} · {new Date(payment.paymentDate).toLocaleDateString()}</span></div>
                  <div className="payment-amount"><strong>{money(payment.amount)}</strong><span className={`payment-status ${payment.status === 'Approved' ? 'is-approved' : payment.status === 'Pending' ? 'is-pending' : 'is-rejected'}`}>{payment.status}</span></div>
                </div>
              )) : <div className="empty-payments">{loading ? 'Loading recent payments…' : 'No payment submissions yet.'}</div>}
            </IonCardContent></IonCard>
          </section>
        </main>
      </IonContent>
    </IonPage>
  );
};

export default AdminDashboard;
