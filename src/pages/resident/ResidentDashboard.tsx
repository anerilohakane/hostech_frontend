import React, { useEffect, useState } from 'react';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonIcon,
  IonCard, IonCardContent, IonRefresher, IonRefresherContent, IonButtons,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  cardOutline, documentTextOutline, chatbubbleEllipsesOutline,
  logOutOutline, homeOutline, shieldCheckmarkOutline, calendarOutline, arrowForwardOutline,
  wifiOutline, restaurantOutline, flashOutline, eyeOutline, moonOutline,
} from 'ionicons/icons';
import { rentService, paymentService, authService, notificationService } from '../../services';
import NotificationBellButton from '../../components/NotificationBellButton';
import { BACKEND_ORIGIN } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useHistory } from 'react-router-dom';
import { getCalendarDaysRemaining, pickCurrentRentRecord } from '../../utils/dateUtils';
import './ResidentDashboard.css';

const ResidentDashboard: React.FC = () => {
  const [profile, setProfile] = useState<any>(null);
  const [currentRent, setCurrentRent] = useState<any>(null);
  const [recentReceipt, setRecentReceipt] = useState<any>(null);
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();
  const history = useHistory();

  const loadData = async () => {
    try {
      const [meRes, rentRes, receiptsRes, notifRes] = await Promise.all([
        authService.getMe(),
        rentService.getRentRecords(),
        paymentService.getReceipts(),
        notificationService.getAll().catch(() => null),
      ]);
      setProfile(meRes.residentProfile);
      if (rentRes?.length) setCurrentRent(pickCurrentRentRecord(rentRes));
      if (receiptsRes?.length) setRecentReceipt(receiptsRes[0]);
      if (notifRes) setUnreadNotifications(Number(notifRes.unreadCount || 0));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  useIonViewWillEnter(() => {
    notificationService
      .getAll()
      .then((res) => {
        if (res) setUnreadNotifications(Number(res.unreadCount || 0));
      })
      .catch(() => {});
  });
  const doRefresh = async (event: CustomEvent) => { await loadData(); event.detail.complete(); };
  const outstanding = currentRent?.outstandingAmount ?? 0;
  const isUpcoming = currentRent?.status === 'Upcoming';
  const rentIsDue = outstanding > 0 && !isUpcoming;
  const roomNumber = profile?.roomId?.roomNumber;

  // Plan & Date calculations
  const paymentPlan = profile?.paymentPlan || 'monthly';
  const lastPaymentAmount = profile?.lastPaymentAmount || 0;
  const paidUntilDate = profile?.paidUntilDate;

  // Next due date: if tenant is covered by paidUntilDate beyond currentRent, use paidUntilDate; otherwise currentRent.dueDate
  const effectiveDueDate = currentRent?.dueDate ? new Date(currentRent.dueDate) : paidUntilDate ? new Date(paidUntilDate) : null;
  const reminderStartDate = currentRent?.reminderStartDate ? new Date(currentRent.reminderStartDate) : null;
  const remainingDays = getCalendarDaysRemaining(effectiveDueDate);

  return (
    <IonPage className="resident-dashboard">
      <IonHeader>
        <IonToolbar className="dashboard-toolbar">
          <div className="dashboard-brand">
            <div className="brand-wordmark"><strong>Host<span>Tech</span></strong></div>
          </div>
          <IonButtons slot="end">
            <NotificationBellButton
              count={unreadNotifications}
              onClick={() => history.push('/resident/notifications')}
            />
            <IonButton fill="clear" onClick={() => { logout(); history.replace('/login'); }} aria-label="Log out"><IonIcon icon={logOutOutline} slot="icon-only" /></IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="dashboard-content">
        <IonRefresher slot="fixed" onIonRefresh={doRefresh}><IonRefresherContent /></IonRefresher>
        <main className="resident-main">
          <section className="resident-welcome">
            <div className="resident-welcome-copy">
              <span className="resident-kicker"><IonIcon icon={shieldCheckmarkOutline} /> YOUR RESIDENCE</span>
              <h1>Hi, {profile?.fullName?.split(' ')[0] || user?.name?.split(' ')[0] || 'there'}</h1>
              <p>Everything you need for a comfortable stay.</p>
            </div>
            <div className="room-pill"><IonIcon icon={homeOutline} /> {roomNumber ? `Room ${roomNumber}` : 'Room details'}</div>
          </section>

          <section className={`rent-summary ${rentIsDue ? 'rent-due' : 'rent-clear'}`}>
            <div className="rent-summary-top">
              <div>
                <span className="section-kicker">RENT & BILLING</span>
                <h2>
                  {isUpcoming
                    ? 'Upcoming Rent Cycle'
                    : rentIsDue
                    ? currentRent?.status === 'Overdue'
                      ? 'Your rent is overdue'
                      : 'Your rent is due'
                    : 'You’re all caught up'}
                </h2>
              </div>
              <span className={`rent-status ${rentIsDue ? 'status-due' : 'status-paid'}`}>{currentRent?.status || (loading ? 'Checking' : 'Paid')}</span>
            </div>
            <div className="rent-amount">₹{outstanding.toLocaleString('en-IN')}</div>
            {currentRent?.electricityAmount > 0 && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.12)',
                borderRadius: '12px',
                padding: '10px 14px',
                margin: '10px 0',
                fontSize: '13px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#fef08a', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700 }}>
                    <IonIcon icon={flashOutline} /> Room Light Bill
                  </span>
                  <strong style={{ color: '#ffffff' }}>₹{currentRent.electricityAmount.toLocaleString('en-IN')}</strong>
                </div>
                <div style={{ fontSize: '11px', color: '#e2e8f0', display: 'flex', justifyContent: 'space-between' }}>
                  <span>
                    Rent: ₹{currentRent.rentAmount?.toLocaleString('en-IN')} + Electricity: ₹{currentRent.electricityAmount?.toLocaleString('en-IN')}
                  </span>
                  {currentRent.electricityBillUrl && (() => {
                    const token = localStorage.getItem('pg_auth_token') || localStorage.getItem('token');
                    const rawUrl = currentRent.electricityBillUrl.startsWith('http')
                      ? currentRent.electricityBillUrl
                      : `${BACKEND_ORIGIN}${currentRent.electricityBillUrl}`;
                    const finalUrl = token && !rawUrl.includes('token=')
                      ? `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`
                      : rawUrl;
                    return (
                      <a
                        href={finalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#93c5fd', textDecoration: 'underline', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '2px' }}
                      >
                        <IonIcon icon={eyeOutline} /> View Bill Copy
                      </a>
                    );
                  })()}
                </div>
              </div>
            )}
            <div className="rent-due-date">
              <IonIcon icon={calendarOutline} />{' '}
              {effectiveDueDate
                ? `Pay Till: ${effectiveDueDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
                : 'Current balance'}
              {reminderStartDate && (
                <span style={{ display: 'block', fontSize: '11px', color: '#e2e8f0', marginTop: '2px', marginLeft: '20px' }}>
                  Reminder window starts: {reminderStartDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} onwards
                </span>
              )}
              {remainingDays !== null && (
                <span
                  style={{
                    marginLeft: '8px',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    fontSize: '11px',
                    fontWeight: 700,
                    background: remainingDays < 0 ? '#fee2e2' : remainingDays <= 3 ? '#fef3c7' : 'rgba(255, 255, 255, 0.2)',
                    color: remainingDays < 0 ? '#b91c1c' : remainingDays <= 3 ? '#92400e' : '#ffffff',
                  }}
                >
                  {remainingDays < 0 ? `${Math.abs(remainingDays)}d overdue` : remainingDays === 0 ? 'Due today' : `${remainingDays}d remaining`}
                </span>
              )}
            </div>

            {/* Current Payment Plan & Coverage Banner */}
            <div
              style={{
                marginTop: '12px',
                padding: '10px 14px',
                background: 'rgba(255, 255, 255, 0.12)',
                borderRadius: '12px',
                fontSize: '12px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px',
              }}
            >
              <div>
                <span style={{ color: '#fef08a', textTransform: 'uppercase', fontSize: '10px', fontWeight: 800 }}>Payment Plan</span>
                <strong style={{ display: 'block', color: '#ffffff', textTransform: 'capitalize', fontSize: '13px' }}>
                  {paymentPlan} Plan
                </strong>
              </div>
              <div>
                <span style={{ color: '#fef08a', textTransform: 'uppercase', fontSize: '10px', fontWeight: 800 }}>Last Paid</span>
                <strong style={{ display: 'block', color: '#ffffff', fontSize: '13px' }}>
                  {lastPaymentAmount > 0 ? `₹${lastPaymentAmount.toLocaleString('en-IN')}` : 'None recorded'}
                </strong>
              </div>
            </div>

            <div className="rent-actions">
              <IonButton onClick={() => history.push('/resident/pay')} style={{ fontWeight: 800 }}>
                <IonIcon icon={cardOutline} slot="start" /> Make Next Payment
              </IonButton>
              <IonButton fill="outline" onClick={() => history.push('/resident/history')}>Payment history</IonButton>
            </div>
          </section>

          <section className="resident-services">
            <div className="resident-section-title"><div><span className="section-kicker">AT YOUR FINGERTIPS</span><h2>Quick services</h2></div><span>Available anytime</span></div>
            <div className="resident-service-grid">
              <button className="resident-service" onClick={() => history.push('/resident/history')}><span className="service-icon service-teal"><IonIcon icon={documentTextOutline} /></span><strong>Receipts</strong><small>Payments & history</small></button>
              <button className="resident-service" onClick={() => history.push('/resident/attendance')}><span className="service-icon service-teal"><IonIcon icon={moonOutline} /></span><strong>My Attendance</strong><small>Nightly roll & requests</small></button>
              <button className="resident-service" onClick={() => history.push('/resident/complaints')}><span className="service-icon service-clay"><IonIcon icon={chatbubbleEllipsesOutline} /></span><strong>Get help</strong><small>Requests & complaints</small></button>
              <button className="resident-service" onClick={() => history.push('/resident/documents')}><span className="service-icon service-sage"><IonIcon icon={shieldCheckmarkOutline} /></span><strong>Documents</strong><small>Agreements & KYC</small></button>
              <button className="resident-service" onClick={() => history.push('/resident/profile')}><span className="service-icon service-sand"><IonIcon icon={homeOutline} /></span><strong>My room</strong><small>Stay & profile details</small></button>
            </div>
          </section>

          <section className="resident-life">
            <div className="resident-section-title"><div><span className="section-kicker">MAKE YOURSELF AT HOME</span><h2>Life around here</h2></div></div>
            <div className="resident-life-cards">
              <article className="resident-life-card" style={{ backgroundImage: "linear-gradient(180deg, transparent 15%, rgba(27,42,39,.78) 100%), url('/dining-area.jpg')" }}><span><IonIcon icon={restaurantOutline} /> SHARED DINING</span><strong>Good food, good company</strong></article>
              <article className="resident-life-card" style={{ backgroundImage: "linear-gradient(180deg, transparent 15%, rgba(27,42,39,.78) 100%), url('/gaming-lounge.jpg')" }}><span><IonIcon icon={wifiOutline} /> COMMUNITY SPACE</span><strong>Room to relax and connect</strong></article>
            </div>
          </section>

          {recentReceipt && <IonCard className="recent-receipt"><IonCardContent>
            <div className="receipt-icon"><IonIcon icon={cardOutline} /></div>
            <div className="receipt-copy"><span className="section-kicker">LATEST RECEIPT</span><strong>₹{recentReceipt.amount?.toLocaleString('en-IN')} paid</strong><small>{recentReceipt.rentMonth} · {recentReceipt.paymentMethod}</small></div>
            <IonButton fill="clear" onClick={() => history.push('/resident/history')} aria-label="View payment receipt"><IonIcon icon={arrowForwardOutline} /></IonButton>
          </IonCardContent></IonCard>}
        </main>
      </IonContent>
    </IonPage>
  );
};

export default ResidentDashboard;
