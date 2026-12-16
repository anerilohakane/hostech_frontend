import React from 'react';
import { IonIcon } from '@ionic/react';
import { notificationsOutline } from 'ionicons/icons';
import './NotificationBellButton.css';

interface NotificationBellButtonProps {
  count: number;
  onClick: () => void;
}

/**
 * Toolbar notification bell button with compact corner unread-count badge.
 */
const NotificationBellButton: React.FC<NotificationBellButtonProps> = ({ count, onClick }) => (
  <button
    type="button"
    className="ht-bell-btn"
    onClick={onClick}
    aria-label={count > 0 ? `Notifications (${count} unread)` : 'Notifications'}
  >
    <span className="ht-bell-icon-wrap">
      <IonIcon icon={notificationsOutline} className="ht-bell-icon" />
      {count > 0 && (
        <span className="ht-bell-badge">{count > 99 ? '99+' : count}</span>
      )}
    </span>
  </button>
);

export default NotificationBellButton;
