import React from 'react';
import { IonIcon } from '@ionic/react';
import { Link } from 'react-router-dom';
import {
  arrowForwardOutline,
  bedOutline,
  businessOutline,
  cashOutline,
  checkmarkDoneCircleOutline,
  chatbubbleEllipsesOutline,
  documentTextOutline,
  peopleOutline,
  shieldCheckmarkOutline,
  trendingUpOutline,
} from 'ionicons/icons';
import { PublicLayout } from '../../components/PublicLayout';
import { PricingSection } from '../../components/PricingSection';
import { useAuth } from '../../context/AuthContext';

const FEATURES = [
  {
    icon: businessOutline,
    title: 'PG & Property Management',
    desc: 'Organize single or multiple PG properties under one workspace with isolated owner data, property rules, sharing rent defaults, and bank/UPI payout configuration.',
  },
  {
    icon: bedOutline,
    title: 'Room & Bed Management',
    desc: 'Configure floors, AC/Non-AC rooms, single-occupancy or 2/3/4-sharing capacities, track live vacant beds, and split monthly room electricity bills fairly.',
  },
  {
    icon: peopleOutline,
    title: 'Tenant Management & KYC',
    desc: 'Onboard residents with assigned rooms, Aadhaar/PAN verification proofs, emergency contacts, billing plans (Monthly, Quarterly, Yearly), and clean checkout settlements.',
  },
  {
    icon: cashOutline,
    title: 'Rent Tracking & Payment Records',
    desc: 'Generate monthly rent ledgers carrying forward balances, verify UTR & screenshot proofs, record offline cash handovers, and issue downloadable PDF rent receipts.',
  },
  {
    icon: chatbubbleEllipsesOutline,
    title: 'Complaint & Notice Operations',
    desc: 'Receive tenant maintenance tickets categorized by priority, update work status with resolution remarks, and broadcast announcements to all active residents.',
  },
  {
    icon: documentTextOutline,
    title: 'Excel Exports & Audit Trail',
    desc: 'Download monthly rent spreadsheets and payment receipt ledgers in .xlsx format with complete owner-scoped audit history.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Register Your PG Workspace',
    desc: 'PG owners complete the 5-step onboarding wizard, configure rooms and bank/UPI payout details, and activate their HostTech software subscription.',
  },
  {
    step: '02',
    title: 'Configure Rooms & Rates',
    desc: 'Set up sharing capacities, AC/Non-AC inventory, and electricity billing rules (per-unit kWh or fixed monthly charges) across your properties.',
  },
  {
    step: '03',
    title: 'Onboard Tenants & KYC',
    desc: 'Assign vacant beds, record initial rent/security deposits, select each tenant’s billing plan, and verify uploaded Aadhaar/PAN documents.',
  },
  {
    step: '04',
    title: 'Track Rent & Issue Receipts',
    desc: 'Tenants pay rent directly to your PG bank/UPI account and upload proofs or cash payments; owners verify records and generate PDF receipts.',
  },
];

const BENEFITS = [
  {
    icon: trendingUpOutline,
    title: 'Replace Spreadsheets & Chat Clutter',
    desc: 'Keep bed availability, unpaid dues, security deposits, and utility charges structured in real time instead of scattered across notebooks and WhatsApp chats.',
  },
  {
    icon: shieldCheckmarkOutline,
    title: 'Verified Identity & Payment Logs',
    desc: 'Every tenant KYC document, security deposit adjustment, UTR proof, and cash handover is timestamped and linked to an immutable receipt.',
  },
  {
    icon: checkmarkDoneCircleOutline,
    title: 'Dedicated Resident Mobile & Web Portal',
    desc: 'Tenants get their own portal to inspect monthly dues, view electricity bill copies, raise maintenance issues, and download PDF rent receipts.',
  },
];

const Home: React.FC = () => {
  const { user } = useAuth();
  const dashboardPath =
    user?.role === 'vendor'
      ? '/vendor'
      : user?.role === 'admin' || user?.role === 'staff'
      ? '/admin/dashboard'
      : user?.role === 'resident'
      ? '/resident/dashboard'
      : null;

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="ht-hero-section">
        <div className="ht-container ht-hero-grid">
          <div>
            <div className="ht-eyebrow-pill">
              <IonIcon icon={businessOutline} />
              <span>PG &amp; HOSTEL MANAGEMENT SAAS</span>
            </div>
            <h1 className="ht-hero-title">
              Run your PG &amp; hostel operations in <span>one organized workspace.</span>
            </h1>
            <p className="ht-hero-subtitle">
              HostTech is a B2B software platform built for Paying Guest (PG) owners, hostel operators,
              and co-living managers. Manage properties, room capacity, tenant KYC onboarding, rent
              records, receipts, and maintenance requests from web or mobile.
            </p>

            <div className="ht-hero-ctas">
              <Link to="/register-pg" className="ht-btn-gold">
                <span>Register PG</span>
                <IonIcon icon={arrowForwardOutline} />
              </Link>
              <Link to="/login" className="ht-hero-btn-ghost">
                <span>Login to Portal</span>
              </Link>
              {dashboardPath && (
                <Link to={dashboardPath} className="ht-hero-btn-ghost">
                  <span>Open Dashboard</span>
                </Link>
              )}
            </div>

            <div className="ht-hero-trust">
              <span>
                <IonIcon icon={checkmarkDoneCircleOutline} style={{ color: '#f2c982' }} />
                Owner &amp; Resident Portals
              </span>
              <span>
                <IonIcon icon={checkmarkDoneCircleOutline} style={{ color: '#f2c982' }} />
                Transparent SaaS Subscriptions
              </span>
              <span>
                <IonIcon icon={checkmarkDoneCircleOutline} style={{ color: '#f2c982' }} />
                Direct Owner-to-Tenant Rent Flow
              </span>
            </div>
          </div>

          <div className="ht-hero-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <span style={{ fontSize: '10px', fontWeight: 800, color: '#326d75', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  PLATFORM CAPABILITIES
                </span>
                <h2 style={{ margin: '2px 0 0', fontSize: '18px', fontWeight: 800, fontFamily: "'Manrope', sans-serif", color: '#18363a' }}>
                  Built for Multi-Property PG Teams
                </h2>
              </div>
              <span
                style={{
                  background: '#eaf1ee',
                  color: '#25565d',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '5px 10px',
                  borderRadius: '999px',
                }}
              >
                SaaS Web &amp; App
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
              <div style={{ background: '#f7f5f0', borderRadius: '12px', padding: '12px', border: '1px solid #e6e2d8' }}>
                <span style={{ fontSize: '11px', color: '#5d6f71', fontWeight: 700, display: 'block' }}>Properties &amp; Rooms</span>
                <strong style={{ fontSize: '15px', color: '#18363a' }}>AC / Non-AC &amp; Sharing</strong>
              </div>
              <div style={{ background: '#f7f5f0', borderRadius: '12px', padding: '12px', border: '1px solid #e6e2d8' }}>
                <span style={{ fontSize: '11px', color: '#5d6f71', fontWeight: 700, display: 'block' }}>Tenant Lifecycle</span>
                <strong style={{ fontSize: '15px', color: '#18363a' }}>Onboarding to Checkout</strong>
              </div>
              <div style={{ background: '#f7f5f0', borderRadius: '12px', padding: '12px', border: '1px solid #e6e2d8' }}>
                <span style={{ fontSize: '11px', color: '#5d6f71', fontWeight: 700, display: 'block' }}>Rent &amp; Receipts</span>
                <strong style={{ fontSize: '15px', color: '#18363a' }}>1m / 6m / 12m Ledgers</strong>
              </div>
              <div style={{ background: '#f7f5f0', borderRadius: '12px', padding: '12px', border: '1px solid #e6e2d8' }}>
                <span style={{ fontSize: '11px', color: '#5d6f71', fontWeight: 700, display: 'block' }}>Audit Exports</span>
                <strong style={{ fontSize: '15px', color: '#18363a' }}>Monthly Excel (.xlsx)</strong>
              </div>
            </div>

            <div
              style={{
                background: '#edf5f4',
                border: '1px solid #cfe2de',
                borderRadius: '12px',
                padding: '12px 14px',
                fontSize: '12px',
                lineHeight: 1.55,
                color: '#234a4f',
              }}
            >
              <strong>Clear Billing Model:</strong> PG owners pay HostTech software subscription fees
              to manage their PG properties. Rent &amp; deposits are settled directly between tenants
              and PG owners.
            </div>
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section className="ht-section" id="features">
        <div className="ht-container">
          <div className="ht-sec-head center">
            <span className="ht-sec-kicker">CORE MODULES</span>
            <h2 className="ht-sec-title">Everything required to manage a modern PG or hostel</h2>
            <p className="ht-sec-desc">
              Designed for PG owners, hostel wardens, and residents with clean role separation across
              every screen.
            </p>
          </div>

          <div className="ht-grid-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="ht-card">
                <div className="ht-icon-badge">
                  <IonIcon icon={f.icon} />
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How HostTech Works */}
      <section className="ht-section-alt">
        <div className="ht-container">
          <div className="ht-sec-head center">
            <span className="ht-sec-kicker">WORKFLOW</span>
            <h2 className="ht-sec-title">How HostTech works</h2>
            <p className="ht-sec-desc">
              Launch an independent PG workspace in minutes without custom IT setup.
            </p>
          </div>

          <div className="ht-grid-4">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                style={{
                  background: '#f7f5f0',
                  border: '1px solid #e2ddd4',
                  borderRadius: '18px',
                  padding: '22px',
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    background: '#326d75',
                    color: '#f2c982',
                    fontFamily: "'Manrope', sans-serif",
                    fontWeight: 800,
                    fontSize: '13px',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    marginBottom: '12px',
                  }}
                >
                  STEP {item.step}
                </span>
                <h3 style={{ margin: '0 0 8px', fontSize: '17px', fontWeight: 800, fontFamily: "'Manrope', sans-serif", color: '#18363a' }}>
                  {item.title}
                </h3>
                <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.6, color: '#546668' }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits & Business Model Clarification */}
      <section className="ht-section">
        <div className="ht-container">
          <div className="ht-sec-head">
            <span className="ht-sec-kicker">WHY HOSTTECH</span>
            <h2 className="ht-sec-title">Built for PG owners &amp; hostel operators</h2>
            <p className="ht-sec-desc">
              Save hours on monthly rent reconciliation, resident documentation, and occupancy checks.
            </p>
          </div>

          <div className="ht-grid-3" style={{ marginBottom: '28px' }}>
            {BENEFITS.map((b) => (
              <div key={b.title} className="ht-card">
                <div className="ht-icon-badge" style={{ background: '#fcf5e3', color: '#9f701d' }}>
                  <IonIcon icon={b.icon} />
                </div>
                <h3>{b.title}</h3>
                <p>{b.desc}</p>
              </div>
            ))}
          </div>

          <div className="ht-model-banner">
            <IonIcon icon={shieldCheckmarkOutline} style={{ fontSize: '28px', color: '#326d75', flexShrink: 0 }} />
            <div>
              <h3 style={{ margin: '0 0 6px', fontSize: '17px', fontWeight: 800, color: '#18363a' }}>
                SaaS Subscription Business Model
              </h3>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.65, color: '#33484a' }}>
                HostTech provides PG and hostel management software. PG owners subscribe to HostTech
                on a monthly or annual SaaS plan (billed via Razorpay) to run their operations.
                HostTech does <strong>not</strong> collect, pool, or intermediate tenant rent or
                security deposit funds on behalf of PG owners—tenants pay rent directly to their
                respective PG owner’s configured bank or UPI account, and owners verify and record
                receipts inside HostTech.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="ht-section-alt" id="pricing">
        <div className="ht-container">
          <PricingSection />
        </div>
      </section>

      {/* Final CTA */}
      <section className="ht-section">
        <div className="ht-container">
          <div
            style={{
              background: 'linear-gradient(135deg, #25565d 0%, #326d75 100%)',
              borderRadius: '24px',
              padding: '38px 28px',
              color: '#ffffff',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '20px',
            }}
          >
            <div style={{ maxWidth: '620px' }}>
              <span style={{ color: '#f2c982', fontSize: '11px', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                READY TO GET STARTED?
              </span>
              <h2 style={{ margin: '6px 0 8px', fontSize: '28px', fontFamily: "'Manrope', sans-serif", fontWeight: 800, color: '#ffffff' }}>
                Set up your PG workspace on HostTech today
              </h2>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, color: 'rgba(255,255,255,0.86)' }}>
                Register a new PG operator workspace or sign in to an existing owner or resident account.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <Link to="/register-pg" className="ht-btn-gold">
                <span>Register PG</span>
                <IonIcon icon={arrowForwardOutline} />
              </Link>
              <Link to="/login" className="ht-hero-btn-ghost">
                <span>Login</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Home;
