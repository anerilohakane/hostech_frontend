import React, { useEffect, useState } from 'react';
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
      <div className="ht-ob-illus-card" style={{ gap: '8px' }}>
        <div className="ht-ob-illus-glow" />
        {kind === 'welcome' && <WelcomeDashboardVisual prefersReduced={!!prefersReduced} />}
        {kind === 'properties' && <PropertiesVisual prefersReduced={!!prefersReduced} />}
        {kind === 'residents' && <ResidentsVisual prefersReduced={!!prefersReduced} />}
        {kind === 'payments' && <PaymentsVisual prefersReduced={!!prefersReduced} />}
        {kind === 'operations' && <OperationsVisual prefersReduced={!!prefersReduced} />}
      </div>
    </div>
  );
};

const WelcomeDashboardVisual: React.FC<{ prefersReduced: boolean }> = ({ prefersReduced }) => (
  <>
    <div className="ht-ui-photo-banner">
      <motion.img
        src="/herosection.jpg"
        alt=""
        initial={prefersReduced ? false : { scale: 1.07, opacity: 0.7 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: EASE_OUT }}
      />
      <div className="ht-ui-photo-scrim">
        <div className="ht-ui-row">
          <span className="ht-ui-mini-pill">Live Owner Console</span>
          <span
            style={{
              fontSize: '10px',
              fontWeight: 800,
              color: '#F1C879',
              background: 'rgba(23, 79, 82, 0.75)',
              padding: '3px 8px',
              borderRadius: '999px',
            }}
          >
            ● Synced
          </span>
        </div>
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#FFFFFF' }}>
          Modern PG &amp; Co-Living Workspaces
        </div>
      </div>
    </div>

    <motion.div
      className="ht-ui-panel"
      initial={prefersReduced ? false : { opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
      style={{ position: 'relative', zIndex: 1, padding: '10px 12px' }}
    >
      <div className="ht-ui-row" style={{ marginBottom: '7px' }}>
        <div>
          <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#778383', letterSpacing: '0.04em' }}>
            PORTFOLIO OCCUPANCY
          </div>
          <div style={{ fontSize: '19px', fontWeight: 800, color: '#173F40', lineHeight: 1.15 }}>
            92% <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#286B6D' }}>48 / 52 Beds</span>
          </div>
        </div>
        <svg width="38" height="38" viewBox="0 0 44 44">
          <circle cx="22" cy="22" r="17" fill="none" stroke="#EAE7DD" strokeWidth="5" />
          <motion.circle
            cx="22"
            cy="22"
            r="17"
            fill="none"
            stroke="#174F52"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="106.8"
            initial={prefersReduced ? { strokeDashoffset: 8.5 } : { strokeDashoffset: 106.8 }}
            animate={{ strokeDashoffset: 8.5 }}
            transition={{ duration: 0.85, delay: 0.18, ease: EASE_OUT }}
            transform="rotate(-90 22 22)"
          />
          <circle cx="22" cy="22" r="4" fill="#F1C879" />
        </svg>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '7px' }}>
        <div style={{ background: '#F7F6F1', borderRadius: '10px', padding: '6px 9px' }}>
          <div style={{ fontSize: '9.5px', color: '#778383', fontWeight: 700 }}>Active PGs</div>
          <div style={{ fontSize: '13.5px', color: '#173F40', fontWeight: 800 }}>3 Properties</div>
        </div>
        <div style={{ background: '#F7F6F1', borderRadius: '10px', padding: '6px 9px' }}>
          <div style={{ fontSize: '9.5px', color: '#778383', fontWeight: 700 }}>Rent Status</div>
          <div style={{ fontSize: '13.5px', color: '#174F52', fontWeight: 800 }}>₹2,45,000</div>
        </div>
      </div>
    </motion.div>

    <motion.div
      animate={prefersReduced ? undefined : { y: [0, -3, 0] }}
      transition={prefersReduced ? undefined : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      style={{
        background: 'rgba(255, 255, 255, 0.14)',
        border: '1px solid rgba(241, 200, 121, 0.35)',
        borderRadius: '12px',
        padding: '7px 10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
      }}
    >
      <span style={{ fontSize: '11px', fontWeight: 700, color: '#FFFFFF' }}>
        ✓ Properties • KYC • Receipts
      </span>
      <span style={{ fontSize: '10px', fontWeight: 800, color: '#F1C879' }}>Owner &amp; Resident</span>
    </motion.div>
  </>
);

const PropertiesVisual: React.FC<{ prefersReduced: boolean }> = ({ prefersReduced }) => {
  const properties = [
    {
      name: 'Emerald Nest PG',
      meta: 'AC Single & 2-Sharing',
      occ: 90,
      beds: '18 / 20 Beds',
      left: '2 Left',
      image: '/luxury-bedroom.jpg',
    },
    {
      name: 'Aura Co-Living',
      meta: 'Studio & Twin Sharing',
      occ: 92,
      beds: '24 / 26 Beds',
      left: '2 Left',
      image: '/room-single.jpg',
    },
  ];

  return (
    <>
      <div className="ht-ui-row">
        <span className="ht-ui-mini-pill">Properties &amp; Rooms</span>
        <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.88)' }}>
          16 Rooms Active
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: '1 1 auto', justifyContent: 'center' }}>
        {properties.map((prop, idx) => (
          <motion.div
            key={prop.name}
            className="ht-ui-panel"
            initial={prefersReduced ? false : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: idx * 0.12, ease: EASE_OUT }}
            style={{ padding: '9px 11px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '7px' }}>
              <img src={prop.image} alt="" className="ht-ui-thumb" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="ht-ui-row">
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#173F40', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {prop.name}
                  </div>
                  <span className="ht-ui-badge-gold">{prop.left}</span>
                </div>
                <div style={{ fontSize: '10px', color: '#778383', fontWeight: 600 }}>{prop.meta}</div>
              </div>
            </div>

            <div className="ht-ui-row" style={{ marginBottom: '4px', fontSize: '10px', fontWeight: 700 }}>
              <span style={{ color: '#286B6D' }}>{prop.beds}</span>
              <span style={{ color: '#173F40' }}>{prop.occ}% Occupied</span>
            </div>
            <div style={{ height: '5px', background: '#EAE7DD', borderRadius: '999px', overflow: 'hidden' }}>
              <motion.div
                initial={prefersReduced ? { width: `${prop.occ}%` } : { width: '0%' }}
                animate={{ width: `${prop.occ}%` }}
                transition={{ duration: 0.7, delay: 0.2 + idx * 0.12, ease: EASE_OUT }}
                style={{
                  height: '100%',
                  borderRadius: '999px',
                  background: 'linear-gradient(90deg, #174F52 0%, #286B6D 100%)',
                }}
              />
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        animate={prefersReduced ? undefined : { y: [0, -2, 0] }}
        transition={prefersReduced ? undefined : { duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="ht-ui-row"
        style={{ gap: '6px' }}
      >
        {['AC Rooms', '2-Sharing', 'Single Room'].map((chip) => (
          <span
            key={chip}
            style={{
              flex: 1,
              textAlign: 'center',
              padding: '5px 6px',
              borderRadius: '9px',
              background: 'rgba(255,255,255,0.14)',
              border: '1px solid rgba(255,255,255,0.2)',
              fontSize: '10px',
              fontWeight: 700,
              color: '#FFFFFF',
            }}
          >
            {chip}
          </span>
        ))}
      </motion.div>
    </>
  );
};

const ResidentsVisual: React.FC<{ prefersReduced: boolean }> = ({ prefersReduced }) => {
  const residents = [
    {
      initials: 'AS',
      name: 'Aarav Sharma',
      room: 'Room 204 • Bed A',
      status: 'KYC Verified',
      roomPhoto: '/skyline-bedroom.jpg',
    },
    {
      initials: 'PN',
      name: 'Priya Nair',
      room: 'Room 108 • Single',
      status: 'Checked In',
      roomPhoto: '/bunk-lounge.jpg',
    },
  ];

  return (
    <>
      <div className="ht-ui-photo-banner">
        <motion.img
          src="/bunk-lounge.jpg"
          alt=""
          initial={prefersReduced ? false : { scale: 1.06, opacity: 0.75 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.65, ease: EASE_OUT }}
        />
        <div className="ht-ui-photo-scrim">
          <div className="ht-ui-row">
            <span className="ht-ui-mini-pill">Resident Directory</span>
            <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#F1C879' }}>Zero Paperwork</span>
          </div>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#FFFFFF' }}>
            Seamless Room Allocation &amp; Digital KYC
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
        {residents.map((res, idx) => (
          <motion.div
            key={res.name}
            className="ht-ui-panel"
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: idx * 0.12, ease: EASE_OUT }}
            style={{ padding: '8px 10px' }}
          >
            <div className="ht-ui-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <img src={res.roomPhoto} alt="" className="ht-ui-thumb" style={{ width: '36px', height: '36px' }} />
                <div>
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#173F40' }}>{res.name}</div>
                  <div style={{ fontSize: '10px', color: '#778383', fontWeight: 600 }}>{res.room}</div>
                </div>
              </div>
              <span className="ht-ui-badge-ok">✓ {res.status}</span>
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.4 }}
        className="ht-ui-row"
        style={{
          background: 'rgba(255,255,255,0.13)',
          borderRadius: '11px',
          padding: '7px 10px',
          border: '1px solid rgba(255,255,255,0.2)',
        }}
      >
        <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#FFFFFF' }}>
          Aadhaar &amp; PAN Digital Vault
        </span>
        <span style={{ fontSize: '10px', fontWeight: 800, color: '#F1C879' }}>
          Check-in Ready
        </span>
      </motion.div>
    </>
  );
};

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
    const duration = 700;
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
    const fallbackTimer = window.setTimeout(() => setStatusPaid(true), 760);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fallbackTimer);
    };
  }, [prefersReduced]);

  return (
    <>
      <div className="ht-ui-photo-banner">
        <motion.img
          src="/dining-area.jpg"
          alt=""
          initial={prefersReduced ? false : { scale: 1.06, opacity: 0.75 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.65, ease: EASE_OUT }}
        />
        <div className="ht-ui-photo-scrim">
          <div className="ht-ui-row">
            <span className="ht-ui-mini-pill">Rent &amp; Deposits</span>
            <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#F1C879' }}>1m / 6m / 12m</span>
          </div>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#FFFFFF' }}>
            Direct Owner UPI &amp; Automated Ledgers
          </div>
        </div>
      </div>

      <div className="ht-ui-panel" style={{ padding: '10px 12px' }}>
        <div className="ht-ui-row" style={{ marginBottom: '4px' }}>
          <div>
            <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#778383' }}>THIS CYCLE COLLECTED</div>
            <div style={{ fontSize: '21px', fontWeight: 800, color: '#173F40', lineHeight: 1.15 }}>
              ₹{displayedAmount.toLocaleString('en-IN')}
            </div>
          </div>
          <motion.span
            key={isPaid ? 'paid' : 'pending'}
            initial={prefersReduced ? false : { scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.25 }}
            className={isPaid ? 'ht-ui-badge-ok' : 'ht-ui-badge-gold'}
          >
            {isPaid ? '✓ PAID' : 'PENDING'}
          </motion.span>
        </div>

        <div style={{ fontSize: '10.5px', color: '#778383', fontWeight: 600 }}>
          Security Deposits &amp; Monthly Cycles Tracked
        </div>
      </div>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.2, ease: EASE_OUT }}
        style={{
          background: '#FFFDF8',
          color: '#173F40',
          borderRadius: '13px',
          padding: '8px 11px',
          border: '1px dashed #D6CFC0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div>
          <div style={{ fontSize: '11px', fontWeight: 800 }}>Receipt #HT-2041</div>
          <div style={{ fontSize: '9.5px', color: '#778383', fontWeight: 600 }}>
            Monthly Rent + Utility Split
          </div>
        </div>
        <span
          style={{
            background: '#F1C879',
            color: '#173F40',
            fontSize: '9.5px',
            fontWeight: 800,
            padding: '4px 8px',
            borderRadius: '7px',
          }}
        >
          PDF Ready
        </span>
      </motion.div>
    </>
  );
};

const OperationsVisual: React.FC<{ prefersReduced: boolean }> = ({ prefersReduced }) => (
  <>
    <div className="ht-ui-photo-banner">
      <motion.img
        src="/gaming-lounge.jpg"
        alt=""
        initial={prefersReduced ? false : { scale: 1.06, opacity: 0.75 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.65, ease: EASE_OUT }}
      />
      <div className="ht-ui-photo-scrim">
        <div className="ht-ui-row">
          <span className="ht-ui-mini-pill">Operations &amp; Insights</span>
          <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#F1C879' }}>Anywhere Access</span>
        </div>
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#FFFFFF' }}>
          Rooms, Common Areas &amp; Support Desk
        </div>
      </div>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
      <motion.div
        className="ht-ui-panel"
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: EASE_OUT }}
        style={{ padding: '8px 11px' }}
      >
        <div className="ht-ui-row">
          <div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#173F40' }}>
              AC Servicing • Room 302
            </div>
            <div style={{ fontSize: '10px', color: '#778383', fontWeight: 600 }}>
              Maintenance Ticket #48
            </div>
          </div>
          <span className="ht-ui-badge-ok">✓ Resolved</span>
        </div>
      </motion.div>

      <motion.div
        className="ht-ui-panel"
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: 0.12, ease: EASE_OUT }}
        style={{ padding: '8px 11px' }}
      >
        <div className="ht-ui-row">
          <div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#173F40' }}>
              Monthly Audit Ledger
            </div>
            <div style={{ fontSize: '10px', color: '#778383', fontWeight: 600 }}>
              Rent + Deposit Excel (.xlsx)
            </div>
          </div>
          <span className="ht-ui-badge-gold">Export Ready</span>
        </div>
      </motion.div>
    </div>

    <motion.div
      initial={prefersReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.38, delay: 0.24 }}
      style={{
        background: 'rgba(255,255,255,0.14)',
        border: '1px solid rgba(255,255,255,0.22)',
        borderRadius: '11px',
        padding: '7px 10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: '10.5px',
        fontWeight: 700,
        color: '#FFFFFF',
      }}
    >
      <span>Rent Alerts Dispatched</span>
      <span style={{ color: '#F1C879', fontWeight: 800 }}>12 Tenants Notified</span>
    </motion.div>
  </>
);
