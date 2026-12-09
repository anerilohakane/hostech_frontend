import React from 'react';
import { IonIcon } from '@ionic/react';
import { Link } from 'react-router-dom';
import {
  arrowForwardOutline,
  businessOutline,
  layersOutline,
  peopleOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { PublicLayout } from '../../components/PublicLayout';
import { SITE_CONFIG } from '../../config/site';

const About: React.FC = () => {
  return (
    <PublicLayout>
      <section className="ht-subpage-hero">
        <div className="ht-container">
          <h1>About {SITE_CONFIG.brandName}</h1>
          <p>
            {SITE_CONFIG.companyName} builds cloud and mobile software for Paying Guest (PG)
            accommodations, student hostels, and co-living operators across India.
          </p>
        </div>
      </section>

      <section className="ht-section">
        <div className="ht-container">
          <div className="ht-doc-card" style={{ marginBottom: '26px' }}>
            <h2>What HostTech Does</h2>
            <p>
              Managing a PG or hostel involves daily coordination across vacant beds, sharing rates,
              security deposits, KYC documents, monthly rent cycles, utility bill splitting, and
              resident maintenance tickets. HostTech replaces fragmented manual registers with a
              structured, role-based SaaS platform accessible from desktop web browsers and mobile.
            </p>

            <h2>How Our SaaS Business Model Works</h2>
            <p>
              HostTech operates purely as a B2B software-as-a-service (SaaS) provider for PG and
              hostel operators:
            </p>
            <ul>
              <li>
                <strong>Software Subscriptions:</strong> PG owners subscribe to HostTech on monthly
                or annual software plans (Starter, Growth, or Pro Enterprise) paid directly to
                HostTech via Razorpay.
              </li>
              <li>
                <strong>Direct Rent Settlement:</strong> HostTech does <strong>not</strong> collect,
                hold, pool, or settle tenant rent or security deposit money on behalf of PG owners.
                Tenants transfer rent directly to their PG owner’s configured bank account or UPI ID
                and log/verify payment records in the software.
              </li>
              <li>
                <strong>Multi-Tenant Data Isolation:</strong> Every PG organization gets an
                isolated workspace where owners manage only their own properties, rooms, staff,
                residents, and financial records.
              </li>
            </ul>
          </div>

          <div className="ht-grid-3" style={{ marginBottom: '28px' }}>
            <div className="ht-card">
              <div className="ht-icon-badge">
                <IonIcon icon={businessOutline} />
              </div>
              <h3>For PG Owners &amp; Wardens</h3>
              <p>
                Track bed occupancy, onboard residents with KYC verification, verify rent proofs or
                cash entries, split room electricity bills, and export monthly Excel ledgers.
              </p>
            </div>

            <div className="ht-card">
              <div className="ht-icon-badge">
                <IonIcon icon={peopleOutline} />
              </div>
              <h3>For Hostel Residents</h3>
              <p>
                View assigned room and payment plans, check upcoming or due rent balances, launch
                direct UPI rent payments to the owner, download PDF receipts, and submit complaints.
              </p>
            </div>

            <div className="ht-card">
              <div className="ht-icon-badge">
                <IonIcon icon={layersOutline} />
              </div>
              <h3>Scalable Property Hierarchy</h3>
              <p>
                Built to support single-property hostels up to 10-property co-living groups with up
                to 200 rooms per subscription workspace.
              </p>
            </div>
          </div>

          <div className="ht-model-banner">
            <IonIcon icon={shieldCheckmarkOutline} style={{ fontSize: '26px', color: '#326d75', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <h3 style={{ margin: '0 0 6px', fontSize: '17px', fontWeight: 800, color: '#18363a' }}>
                Explore Plans or Start Onboarding
              </h3>
              <p style={{ margin: '0 0 14px', fontSize: '14px', color: '#3f5355' }}>
                Review transparent subscription pricing or register your PG workspace today.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                <Link to="/pricing" className="ht-btn-outline">View Pricing</Link>
                <Link to="/register-pg" className="ht-btn-primary">
                  <span>Register PG</span>
                  <IonIcon icon={arrowForwardOutline} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default About;
