import React from 'react';
import { IonButton, IonIcon } from '@ionic/react';
import { notificationsOutline } from 'ionicons/icons';

interface NotificationBellButtonProps {
  count: number;
  onClick: () => void;
}

/**
 * Toolbar notification bell button with gold unread-count badge.
 */
const NotificationBellButton: React.FC<NotificationBellButtonProps> = ({ count, onClick }) => (
  <IonButton
    fill="clear"
    onClick={onClick}
    aria-label="Notifications"
    style={{ position: 'relative' }}
  >
    <IonIcon icon={notificationsOutline} slot="icon-only" />
    {count > 0 && (
      <span
        style={{
          position: 'absolute',
          top: '4px',
          right: '2px',
          minWidth: '16px',
          height: '16px',
          borderRadius: '999px',
          background: '#f2c982',
          color: '#1e293b',
          fontSize: '10px',
          fontWeight: 800,
          display: 'grid',
          placeItems: 'center',
          padding: '0 4px',
          lineHeight: 1,
        }}
      >
        {count > 99 ? '99+' : count}
      </span>
    )}
  </IonButton>
);

export default NotificationBellButton;
