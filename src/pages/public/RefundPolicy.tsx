import React from 'react';
import { PublicLayout } from '../../components/PublicLayout';
import { SITE_CONFIG } from '../../config/site';

const RefundPolicy: React.FC = () => {
  return (
    <PublicLayout>
      <section className="ht-subpage-hero">
        <div className="ht-container">
          <h1>Refund &amp; Cancellation Policy</h1>
          <p>
            Subscription cancellation and refund terms for PG owners purchasing {SITE_CONFIG.brandName}{' '}
            software plans.
          </p>
        </div>
      </section>

      <section className="ht-section">
        <div className="ht-container">
          <article className="ht-doc-card">
            <h2>1. Scope — Software Subscription Payments Only</h2>
            <p>
              This Refund &amp; Cancellation Policy applies exclusively to SaaS subscription fees paid
              by PG owners and hostel operators to {SITE_CONFIG.companyName} via Razorpay (for
              onboarding or subscription plan renewals).
            </p>
            <p>
              <strong>Important Note on Tenant Rent &amp; Deposits:</strong> HostTech does not
              collect, hold, or process tenant rent or security deposits on behalf of PG owners. Any
              refunds, deductions, or adjustments of rent or security deposits between a resident and
              a PG owner must be resolved directly between the resident and their PG operator.
            </p>

            <h2>2. Subscription Cancellation</h2>
            <ul>
              <li>
                PG owners may choose not to renew their Monthly or Yearly HostTech subscription
                before the end of the active billing period.
              </li>
              <li>
                Upon non-renewal or expiration, active access to paid workspace features pauses until
                renewed; historical records remain preserved in accordance with our data retention
                practices.
              </li>
              <li>
                Closing or dismissing Razorpay Checkout before completing payment cancels the
                pending order automatically without activating a paid subscription.
              </li>
            </ul>

            <h2>3. Eligibility for Refunds</h2>
            <ul>
              <li>
                <strong>Duplicate or Erroneous Charges:</strong> If you were charged more than once
                for the same subscription order, or debited after a failed onboarding transaction
                without workspace activation, a full refund of the duplicate/failed charge will be
                issued upon verification.
              </li>
              <li>
                <strong>Activated Subscription Cycles:</strong> Once a monthly or yearly workspace
                subscription is provisioned and activated, fees for the current active billing cycle
                are generally non-refundable unless required by applicable law or due to a verified
                service provisioning failure on HostTech’s side.
              </li>
            </ul>

            <h2>4. Refund Processing Timeline</h2>
            <p>
              Approved refunds for eligible Razorpay subscription payments are initiated back to
              the original payment method within <strong>5 to 7 business days</strong> (actual
              credit timing depends on the issuing bank or UPI/card network).
            </p>

            <h2>5. How to Request a Cancellation or Refund Review</h2>
            <p>
              Please email{' '}
              <a href={`mailto:${SITE_CONFIG.supportEmail}`} style={{ color: '#25565d', fontWeight: 700 }}>
                {SITE_CONFIG.supportEmail}
              </a>{' '}
              with your registered owner email, PG name, Razorpay Order ID / Payment ID, and a
              brief description of the issue.
            </p>
          </article>
        </div>
      </section>
    </PublicLayout>
  );
};

export default RefundPolicy;
