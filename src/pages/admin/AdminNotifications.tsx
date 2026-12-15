import React, { useEffect, useState } from 'react';
import {
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonLoading,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/react';
import {
  checkmarkDoneOutline,
  notificationsOutline,
  arrowForwardOutline,
} from 'ionicons/icons';
import { useHistory } from 'react-router-dom';
import { notificationService } from '../../services';

const AdminNotifications: React.FC = () => {
  const history = useHistory();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadNotifications = async () => {
    try {
      const data = await notificationService.getAll();
      setNotifications(data.notifications || []);
      setUnreadCount(Number(data.unreadCount || 0));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, []);

  const handleRefresh = async (e: CustomEvent) => {
    await loadNotifications();
    e.detail.complete();
  };

  const markAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setToastMessage('All owner notifications marked as read.');
      await loadNotifications();
    } catch (err: any) {
      setToastMessage(err?.response?.data?.error || 'Failed to mark notifications read.');
    }
  };

  const handleOpenNotification = async (n: any) => {
    if (!n.isRead) {
      notificationService.markRead(n._id).catch(() => {});
      setNotifications((prev) =>
        prev.map((item) => (item._id === n._id ? { ...item, isRead: true } : item))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }

    const titleLower = String(n.title || '').toLowerCase();
    if (n.type === 'Complaint') {
      history.push('/admin/complaints');
    } else if (n.type === 'Payment' || n.type === 'Receipt') {
      history.push('/admin/payments');
    } else if (titleLower.includes('attendance')) {
      history.push('/admin/attendance');
    } else if (titleLower.includes('profile photo') && n.referenceId) {
      history.push(`/admin/residents/${n.referenceId}`);
    } else if (titleLower.includes('subscription')) {
      history.push('/admin/profile');
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar style={{ '--background': '#326d75', '--color': '#ffffff' }}>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/admin/dashboard" />
          </IonButtons>
          <IonTitle style={{ fontWeight: 800 }}>
            Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
          </IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={markAllRead} disabled={unreadCount === 0} style={{ color: '#ffffff' }}>
              <IonIcon icon={checkmarkDoneOutline} slot="start" />
              Mark Read
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent style={{ '--background': '#f7f5f0' }}>
        <IonRefresher slot="fixed" onIonRefresh={handleRefresh}>
          <IonRefresherContent />
        </IonRefresher>
        <IonLoading isOpen={loading} message="Loading notifications..." />

        <div style={{ maxWidth: '760px', margin: '0 auto', padding: '14px 14px 96px' }}>
          {notifications.length === 0 && !loading ? (
            <div
              style={{
                background: '#ffffff',
                borderRadius: '18px',
                border: '1px solid #e5ebe7',
                padding: '44px 20px',
                textAlign: 'center',
                color: '#64748b',
              }}
            >
              <IonIcon
                icon={notificationsOutline}
                style={{ fontSize: '46px', color: '#94a3b8', marginBottom: '10px' }}
              />
              <h3 style={{ margin: '0 0 6px', color: '#1e293b', fontWeight: 800 }}>
                No Owner Notifications Yet
              </h3>
              <p style={{ margin: 0, fontSize: '13px' }}>
                Tenant payment proofs, issues, profile photo updates, and attendance alerts will appear here.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id}
                onClick={() => void handleOpenNotification(n)}
                style={{
                  background: n.isRead ? '#ffffff' : '#f0fdfa',
                  border: n.isRead ? '1px solid #e5ebe7' : '1.5px solid #5eead4',
                  borderRadius: '16px',
                  padding: '14px 16px',
                  marginBottom: '10px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(30, 58, 56, 0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <IonIcon
                      icon={notificationsOutline}
                      style={{ color: n.isRead ? '#64748b' : '#326d75', fontSize: '20px', flexShrink: 0 }}
                    />
                    <strong style={{ fontSize: '14.5px', color: '#1e293b' }}>{n.title}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                    {!n.isRead && (
                      <IonBadge color="warning" style={{ fontSize: '10px' }}>
                        New
                      </IonBadge>
                    )}
                    <IonIcon icon={arrowForwardOutline} style={{ color: '#64748b', fontSize: '14px' }} />
                  </div>
                </div>
                <p style={{ margin: '6px 0 4px 28px', fontSize: '13px', color: '#475569', lineHeight: 1.45 }}>
                  {n.message}
                </p>
                <div style={{ marginLeft: '28px', fontSize: '11px', color: '#94a3b8' }}>
                  {new Date(n.createdAt).toLocaleString('en-IN')}
                </div>
              </div>
            ))
          )}
        </div>

        <IonToast
          isOpen={!!toastMessage}
          message={toastMessage || ''}
          duration={2500}
          color="dark"
          onDidDismiss={() => setToastMessage(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default AdminNotifications;
