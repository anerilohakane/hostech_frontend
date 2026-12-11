import React from 'react';
import { IonIcon } from '@ionic/react';
import {
  bed,
  business,
  card,
  construct,
  documentText,
  home,
  layers,
  people,
  shieldCheckmark,
} from 'ionicons/icons';
import { motion, useReducedMotion } from 'framer-motion';
import { OnboardingVisualKind } from '../../data/onboardingData';

interface OnboardingIllustrationProps {
  kind: OnboardingVisualKind;
  onViewDetails?: () => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const OnboardingIllustration: React.FC<OnboardingIllustrationProps> = ({ kind, onViewDetails }) => {
  const prefersReduced = useReducedMotion();

  return (
    <div className="ht-ob-illustration-wrap">
      <div className="ht-ob-illus-card">
        {kind === 'welcome' && (
          <WelcomeDashboardVisual prefersReduced={!!prefersReduced} onViewDetails={onViewDetails} />
        )}
        {kind === 'properties' && (
          <PropertiesVisual prefersReduced={!!prefersReduced} onViewDetails={onViewDetails} />
        )}
        {kind === 'residents' && (
          <ResidentsVisual prefersReduced={!!prefersReduced} onViewDetails={onViewDetails} />
        )}
        {kind === 'payments' && (
          <PaymentsVisual prefersReduced={!!prefersReduced} onViewDetails={onViewDetails} />
        )}
        {kind === 'operations' && (
          <OperationsVisual prefersReduced={!!prefersReduced} onViewDetails={onViewDetails} />
        )}
      </div>
    </div>
  );
};

interface PhotoHeaderProps {
  image: string;
  locationLabel: string;
  statusLabel?: string;
  prefersReduced: boolean;
}

const CardPhotoHeader: React.FC<PhotoHeaderProps> = ({
  image,
  locationLabel,
  statusLabel = 'Available',
  prefersReduced,
}) => (
  <div className="ht-ui-photo-banner">
    <motion.img
      src={image}
      alt=""
      initial={prefersReduced ? false : { scale: 1.05, opacity: 0.8 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.6, ease: EASE_OUT }}
    />
    <div className="ht-ui-photo-scrim">
      <div className="ht-ui-row">
        <span className="ht-ui-loc-pill">
          <IonIcon icon={business} style={{ fontSize: '11px', color: '#FFFFFF' }} />
          <span>{locationLabel}</span>
        </span>
        <span className="ht-ui-status-pill">
          <span className="ht-ui-status-dot" />
          <span style={{ color: '#4ADE80' }}>{statusLabel}</span>
        </span>
      </div>
    </div>
  </div>
);

const CardFooterBar: React.FC<{
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ text, actionLabel = 'View Details →', onAction }) => (
  <div className="ht-ui-card-footer">
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: '#E8F3F1', fontWeight: 600 }}>
      <IonIcon icon={shieldCheckmark} style={{ fontSize: '15px', color: '#4B8E73', flexShrink: 0 }} aria-hidden="true" />
      <span>{text}</span>
    </span>
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
      <span style={{ width: '1px', height: '14px', background: 'rgba(255,255,255,0.2)' }} aria-hidden="true" />
      <button
        type="button"
        className="ht-ui-footer-btn"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onAction}
        aria-label={actionLabel}
      >
        {actionLabel}
      </button>
    </span>
  </div>
);

interface VisualProps {
  prefersReduced: boolean;
  onViewDetails?: () => void;
}

const WelcomeDashboardVisual: React.FC<VisualProps> = ({ prefersReduced, onViewDetails }) => (
  <>
    <CardPhotoHeader
      image="/herosection.jpg"
      locationLabel="PG & Hostel Platform"
      statusLabel="Available"
      prefersReduced={prefersReduced}
    />

    <motion.div
      className="ht-ui-panel"
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay: 0.06, ease: EASE_OUT }}
    >
      <div className="ht-ui-row" style={{ marginBottom: '9px' }}>
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '10px',
              fontWeight: 700,
              color: '#526A69',
              letterSpacing: '0.03em',
            }}
          >
            <IonIcon icon={layers} style={{ fontSize: '13px', color: '#326D75' }} />
            <span>ONE UNIFIED WORKSPACE</span>
          </div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#303B3C', lineHeight: 1.15, marginTop: '3px' }}>
            Owners &amp; Residents
          </div>
          <div style={{ fontSize: '10.5px', fontWeight: 500, color: '#7D918A', marginTop: '2px' }}>
            Rooms, KYC, direct UPI rent &amp; reports
          </div>
        </div>

        <div style={{ position: 'relative', width: '48px', height: '48px', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          <svg width="48" height="48" viewBox="0 0 50 50">
            <circle cx="25" cy="25" r="20" fill="#EAF1EE" stroke="#DCE7E3" strokeWidth="5" />
            <motion.circle
              cx="25"
              cy="25"
              r="20"
              fill="none"
              stroke="#326D75"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="125.66"
              initial={prefersReduced ? { strokeDashoffset: 0 } : { strokeDashoffset: 125.66 }}
              animate={{ strokeDashoffset: 0 }}
              transition={{ duration: 0.85, delay: 0.16, ease: EASE_OUT }}
              transform="rotate(-90 25 25)"
            />
          </svg>
          <IonIcon
            icon={home}
            style={{ position: 'absolute', fontSize: '18px', color: '#25565D' }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <div className="ht-ui-stat-subcard">
          <IonIcon icon={bed} style={{ fontSize: '17px', color: '#326D75', flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>Owner Console</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>PG &amp; Tenants</div>
          </div>
        </div>

        <div className="ht-ui-stat-subcard">
          <IonIcon icon={people} style={{ fontSize: '17px', color: '#326D75', flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>Resident App</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>Rent &amp; Receipts</div>
          </div>
        </div>
      </div>
    </motion.div>

    <CardFooterBar text="Built for modern PG operations" actionLabel="View Details →" onAction={onViewDetails} />
  </>
);

const PropertiesVisual: React.FC<VisualProps> = ({ prefersReduced, onViewDetails }) => (
  <>
    <CardPhotoHeader
      image="/luxury-bedroom.jpg"
      locationLabel="Multi-Property Setup"
      statusLabel="Dynamic Rooms"
      prefersReduced={prefersReduced}
    />

    <div className="ht-ui-panel">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {[
          {
            title: 'Room & Sharing Setup',
            detail: 'AC / Non-AC, single to multi-sharing beds',
            badge: 'Custom',
            img: '/room-single.jpg',
          },
          {
            title: 'Branches & Electricity',
            detail: 'Multi-PG isolation & room light bills',
            badge: 'Live Sync',
            img: '/skyline-bedroom.jpg',
          },
        ].map((item, idx) => (
          <motion.div
            key={item.title}
            initial={prefersReduced ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.38, delay: idx * 0.12, ease: EASE_OUT }}
            style={{
              background: '#F7F8F6',
              border: '1px solid #E5EBE7',
              borderRadius: '12px',
              padding: '7px 9px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
              <img src={item.img} alt="" className="ht-ui-thumb" style={{ width: '34px', height: '34px' }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>{item.title}</div>
                <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.detail}
                </div>
              </div>
            </div>
            <span className="ht-ui-badge-ok">{item.badge}</span>
          </motion.div>
        ))}
      </div>
    </div>

    <CardFooterBar
      text="Organize every branch & bed dynamically"
      actionLabel="View Details →"
      onAction={onViewDetails}
    />
  </>
);

const ResidentsVisual: React.FC<VisualProps> = ({ prefersReduced, onViewDetails }) => (
  <>
    <CardPhotoHeader
      image="/bunk-lounge.jpg"
      locationLabel="Resident Lifecycle & KYC"
      statusLabel="Digital Vault"
      prefersReduced={prefersReduced}
    />

    <div className="ht-ui-panel">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {[
          {
            title: 'Guided Onboarding & Emails',
            meta: 'Rent paid, deposit & auto login mail',
            tag: 'Auto Mail',
            photo: '/skyline-bedroom.jpg',
          },
          {
            title: 'KYC Vault & Check-Out Logs',
            meta: 'Aadhaar, PAN, room & stay history',
            tag: 'Verified ✓',
            photo: '/luxury-bedroom.jpg',
          },
        ].map((res, idx) => (
          <motion.div
            key={res.title}
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: idx * 0.12, ease: EASE_OUT }}
            style={{
              background: '#F7F8F6',
              border: '1px solid #E5EBE7',
              borderRadius: '12px',
              padding: '7px 9px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
              <img src={res.photo} alt="" className="ht-ui-thumb" style={{ width: '34px', height: '34px' }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>{res.title}</div>
                <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {res.meta}
                </div>
              </div>
            </div>
            <span className="ht-ui-badge-ok">{res.tag}</span>
          </motion.div>
        ))}
      </div>
    </div>

    <CardFooterBar
      text="Keep tenant records & deposits organized"
      actionLabel="View Details →"
      onAction={onViewDetails}
    />
  </>
);

const PaymentsVisual: React.FC<VisualProps> = ({ prefersReduced, onViewDetails }) => (
  <>
    <CardPhotoHeader
      image="/dining-area.jpg"
      locationLabel="Rent Cycles & Direct UPI"
      statusLabel="Owner UPI"
      prefersReduced={prefersReduced}
    />

    <motion.div
      className="ht-ui-panel"
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE_OUT }}
    >
      <div className="ht-ui-row" style={{ marginBottom: '8px' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '10px', fontWeight: 700, color: '#526662' }}>BILLING &amp; COLLECTIONS</div>
          <div style={{ fontSize: '17px', fontWeight: 800, color: '#303B3C', lineHeight: 1.2, marginTop: '2px' }}>
            Direct Owner-to-Tenant Flow
          </div>
        </div>
        <span className="ht-ui-badge-ok">✓ Receipts</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <div className="ht-ui-stat-subcard">
          <IonIcon icon={card} style={{ fontSize: '16px', color: '#326D75', flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>UPI Intent</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>Direct to Owner</div>
          </div>
        </div>
        <div className="ht-ui-stat-subcard">
          <IonIcon icon={documentText} style={{ fontSize: '16px', color: '#326D75', flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>Rent Cycles</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#326D75' }}>1m / 6m / 12m</div>
          </div>
        </div>
      </div>
    </motion.div>

    <CardFooterBar
      text="Track dues, light bills & payment status"
      actionLabel="View Details →"
      onAction={onViewDetails}
    />
  </>
);

const OperationsVisual: React.FC<VisualProps> = ({ prefersReduced, onViewDetails }) => (
  <>
    <CardPhotoHeader
      image="/gaming-lounge.jpg"
      locationLabel="PG Operations & Reports"
      statusLabel="Cloud Synced"
      prefersReduced={prefersReduced}
    />

    <div className="ht-ui-panel">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: EASE_OUT }}
          style={{
            background: '#F7F8F6',
            border: '1px solid #E5EBE7',
            borderRadius: '12px',
            padding: '7px 9px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <IonIcon icon={construct} style={{ fontSize: '17px', color: '#326D75', flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>Maintenance &amp; Issues</div>
              <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>Raise &amp; resolve room tickets in-app</div>
            </div>
          </div>
          <span className="ht-ui-badge-ok">Tracked</span>
        </motion.div>

        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.12, ease: EASE_OUT }}
          style={{
            background: '#F7F8F6',
            border: '1px solid #E5EBE7',
            borderRadius: '12px',
            padding: '7px 9px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <IonIcon icon={documentText} style={{ fontSize: '17px', color: '#A66B12', flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>Monthly Audit Exports</div>
              <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>Excel (.xlsx) &amp; expiry reminders</div>
            </div>
          </div>
          <span className="ht-ui-badge-orange">Export</span>
        </motion.div>
      </div>
    </div>

    <CardFooterBar
      text="Manage your PG anytime, anywhere"
      actionLabel="Start Now →"
      onAction={onViewDetails}
    />
  </>
);
