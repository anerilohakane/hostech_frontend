import React, { useEffect, useState } from 'react';
import { IonIcon } from '@ionic/react';
import {
  bed,
  home,
  locationSharp,
  people,
  shieldCheckmark,
} from 'ionicons/icons';
import { motion, useReducedMotion } from 'framer-motion';
import { OnboardingVisualKind } from '../../data/onboardingData';

interface OnboardingIllustrationProps {
  kind: OnboardingVisualKind;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const OnboardingIllustration: React.FC<OnboardingIllustrationProps> = ({ kind }) => {
  const prefersReduced = useReducedMotion();

  return (
    <div className="ht-ob-illustration-wrap" aria-hidden="true">
      <div className="ht-ob-illus-card">
        {kind === 'welcome' && <WelcomeDashboardVisual prefersReduced={!!prefersReduced} />}
        {kind === 'properties' && <PropertiesVisual prefersReduced={!!prefersReduced} />}
        {kind === 'residents' && <ResidentsVisual prefersReduced={!!prefersReduced} />}
        {kind === 'payments' && <PaymentsVisual prefersReduced={!!prefersReduced} />}
        {kind === 'operations' && <OperationsVisual prefersReduced={!!prefersReduced} />}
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
  statusLabel = 'Active',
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
          <IonIcon icon={locationSharp} style={{ fontSize: '11px', color: '#FFFFFF' }} />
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

const CardFooterBar: React.FC<{ text: string; actionLabel?: string }> = ({
  text,
  actionLabel = 'View Details →',
}) => (
  <div className="ht-ui-card-footer">
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: '#E8F3F1', fontWeight: 600 }}>
      <IonIcon icon={shieldCheckmark} style={{ fontSize: '15px', color: '#4B8E73', flexShrink: 0 }} />
      <span>{text}</span>
    </span>
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
      <span style={{ width: '1px', height: '14px', background: 'rgba(255,255,255,0.2)' }} />
      <span style={{ color: '#F2C982', fontWeight: 800 }}>{actionLabel}</span>
    </span>
  </div>
);

const WelcomeDashboardVisual: React.FC<{ prefersReduced: boolean }> = ({ prefersReduced }) => (
  <>
    <CardPhotoHeader
      image="/herosection.jpg"
      locationLabel="A1 PG, Kopargaon"
      statusLabel="Active"
      prefersReduced={prefersReduced}
    />

    <motion.div
      className="ht-ui-panel"
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay: 0.06, ease: EASE_OUT }}
    >
      <div className="ht-ui-row" style={{ marginBottom: '9px' }}>
        <div>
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
            <IonIcon icon={people} style={{ fontSize: '13px', color: '#326D75' }} />
            <span>TOTAL OCCUPANCY</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '2px' }}>
            <span style={{ fontSize: '25px', fontWeight: 800, color: '#303B3C', lineHeight: 1 }}>
              82%
            </span>
            <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#4B8E73' }}>↑ 2%</span>
            <span style={{ fontSize: '10.5px', fontWeight: 500, color: '#7D918A' }}>vs last month</span>
          </div>
        </div>

        <div style={{ position: 'relative', width: '50px', height: '50px', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          <svg width="50" height="50" viewBox="0 0 50 50">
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
              initial={prefersReduced ? { strokeDashoffset: 22.6 } : { strokeDashoffset: 125.66 }}
              animate={{ strokeDashoffset: 22.6 }}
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
            <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>Total Rooms</div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#303B3C' }}>
              248 <span style={{ fontSize: '11px', fontWeight: 600, color: '#7D918A' }}>/ 300</span>
            </div>
          </div>
        </div>

        <div className="ht-ui-stat-subcard">
          <IonIcon icon={people} style={{ fontSize: '17px', color: '#326D75', flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>Active Tenants</div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#303B3C' }}>
              72 <span style={{ fontSize: '11px', fontWeight: 600, color: '#7D918A' }}>/ 248</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>

    <CardFooterBar text="Your PG is running smoothly!" />
  </>
);

const PropertiesVisual: React.FC<{ prefersReduced: boolean }> = ({ prefersReduced }) => (
  <>
    <CardPhotoHeader
      image="/luxury-bedroom.jpg"
      locationLabel="Emerald Nest PG • Rooms"
      statusLabel="18 / 20 Beds"
      prefersReduced={prefersReduced}
    />

    <div className="ht-ui-panel">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {[
          { title: 'AC Single & 2-Sharing', detail: '18 / 20 Occupied • 2 Beds Left', occ: 90, img: '/room-single.jpg' },
          { title: 'Aura Co-Living Wing', detail: '24 / 26 Occupied • Twin Sharing', occ: 92, img: '/skyline-bedroom.jpg' },
        ].map((room, idx) => (
          <motion.div
            key={room.title}
            initial={prefersReduced ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.38, delay: idx * 0.12, ease: EASE_OUT }}
            style={{ background: '#F7F8F6', border: '1px solid #E5EBE7', borderRadius: '12px', padding: '7px 9px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '5px' }}>
              <img src={room.img} alt="" className="ht-ui-thumb" style={{ width: '34px', height: '34px' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="ht-ui-row">
                  <span style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>{room.title}</span>
                  <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#326D75' }}>{room.occ}%</span>
                </div>
                <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>{room.detail}</div>
              </div>
            </div>
            <div style={{ height: '4px', background: '#DCE7E3', borderRadius: '999px', overflow: 'hidden' }}>
              <motion.div
                initial={prefersReduced ? { width: `${room.occ}%` } : { width: '0%' }}
                animate={{ width: `${room.occ}%` }}
                transition={{ duration: 0.65, delay: 0.16 + idx * 0.12, ease: EASE_OUT }}
                style={{ height: '100%', background: '#326D75', borderRadius: '999px' }}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </div>

    <CardFooterBar text="Multi-property room capacity synced" actionLabel="Manage Rooms →" />
  </>
);

const ResidentsVisual: React.FC<{ prefersReduced: boolean }> = ({ prefersReduced }) => (
  <>
    <CardPhotoHeader
      image="/bunk-lounge.jpg"
      locationLabel="Resident KYC & Onboarding"
      statusLabel="Verified"
      prefersReduced={prefersReduced}
    />

    <div className="ht-ui-panel">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {[
          { name: 'Aarav Sharma', meta: 'Room 204 • Bed A • Deposit ₹12k', tag: 'KYC ✓', photo: '/skyline-bedroom.jpg' },
          { name: 'Priya Nair', meta: 'Room 108 • Single • Checked In', tag: 'Active', photo: '/luxury-bedroom.jpg' },
        ].map((res, idx) => (
          <motion.div
            key={res.name}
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
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>{res.name}</div>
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

    <CardFooterBar text="Aadhaar & PAN records secured" actionLabel="View KYC →" />
  </>
);

const PaymentsVisual: React.FC<{ prefersReduced: boolean }> = ({ prefersReduced }) => {
  const [amount, setAmount] = useState(18500);
  const [statusPaid, setStatusPaid] = useState(false);

  const displayedAmount = prefersReduced ? 84500 : amount;
  const isPaid = prefersReduced || statusPaid;

  useEffect(() => {
    if (prefersReduced) return;
    let rafId = 0;
    const startValue = 18500;
    const targetValue = 84500;
    const duration = 680;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAmount(Math.round(startValue + (targetValue - startValue) * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setStatusPaid(true);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    const fallbackTimer = window.setTimeout(() => setStatusPaid(true), 740);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fallbackTimer);
    };
  }, [prefersReduced]);

  return (
    <>
      <CardPhotoHeader
        image="/dining-area.jpg"
        locationLabel="Rent & Security Deposits"
        statusLabel="UPI Live"
        prefersReduced={prefersReduced}
      />

      <div className="ht-ui-panel">
        <div className="ht-ui-row" style={{ marginBottom: '8px' }}>
          <div>
            <div style={{ fontSize: '10px', fontWeight: 700, color: '#526662' }}>RENT COLLECTED (CYCLE)</div>
            <div style={{ fontSize: '23px', fontWeight: 800, color: '#303B3C', lineHeight: 1.15 }}>
              ₹{displayedAmount.toLocaleString('en-IN')}
            </div>
          </div>
          <span className={isPaid ? 'ht-ui-badge-ok' : 'ht-ui-badge-orange'}>
            {isPaid ? '✓ PAID' : 'PENDING'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div className="ht-ui-stat-subcard">
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>Receipt #HT-2041</div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>PDF Ready</div>
            </div>
          </div>
          <div className="ht-ui-stat-subcard">
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>Rent Cycles</div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#326D75' }}>1m / 6m / 12m</div>
            </div>
          </div>
        </div>
      </div>

      <CardFooterBar text="Direct owner UPI & digital receipts" actionLabel="View Ledger →" />
    </>
  );
};

const OperationsVisual: React.FC<{ prefersReduced: boolean }> = ({ prefersReduced }) => (
  <>
    <CardPhotoHeader
      image="/gaming-lounge.jpg"
      locationLabel="PG Operations & Reports"
      statusLabel="Online"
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
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>AC Servicing • Room 302</div>
            <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>Maintenance Ticket #48</div>
          </div>
          <span className="ht-ui-badge-ok">✓ Resolved</span>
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
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#303B3C' }}>Monthly Rent Ledger</div>
            <div style={{ fontSize: '10px', color: '#7D918A', fontWeight: 600 }}>Excel (.xlsx) &amp; Alerts Synced</div>
          </div>
          <span className="ht-ui-badge-orange">Export</span>
        </motion.div>
      </div>
    </div>

    <CardFooterBar text="12 rent alerts sent automatically" actionLabel="Start Now →" />
  </>
);
