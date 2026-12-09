import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';
import { PricingSection } from '../../components/PricingSection';

const Pricing: React.FC = () => {
  return (
    <PublicLayout>
      <section className="ht-subpage-hero">
        <div className="ht-container">
          <h1>Subscription Pricing</h1>
          <p>
            Transparent monthly and annual SaaS plans paid by PG &amp; hostel owners for using
            HostTech software. No per-tenant commission on rent.
          </p>
        </div>
      </section>

      <section className="ht-section">
        <div className="ht-container">
          <PricingSection compactHeading />

          <div className="ht-doc-card" style={{ marginTop: '36px' }}>
            <h2>Subscription Billing Terms Summary</h2>
            <ul>
              <li>
                <strong>Who Pays Subscription Fees:</strong> Only PG / hostel business owners pay
                HostTech for software access. Residents use their assigned resident portal at no
                charge from HostTech.
              </li>
              <li>
                <strong>Payment Processing:</strong> Subscription fees for onboarding and plan
                renewals are processed securely via Razorpay in Indian Rupees (INR).
              </li>
              <li>
                <strong>Direct Tenant Rent Collection:</strong> HostTech does not collect tenant
                rent or deposits on behalf of PG owners. Tenants pay rent directly to their PG
                owner’s bank account or UPI ID.
              </li>
              <li>
                <strong>Related Policies:</strong> Review our{' '}
                <Link to="/terms" style={{ color: '#25565d', fontWeight: 700 }}>Terms &amp; Conditions</Link>
                {' '}and{' '}
                <Link to="/refund-policy" style={{ color: '#25565d', fontWeight: 700 }}>Refund &amp; Cancellation Policy</Link>
                {' '}for full subscription details.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Pricing;
