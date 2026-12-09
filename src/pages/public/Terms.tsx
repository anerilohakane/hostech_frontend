import React from 'react';
import { PublicLayout } from '../../components/PublicLayout';
import { SITE_CONFIG } from '../../config/site';

const Terms: React.FC = () => {
  return (
    <PublicLayout>
      <section className="ht-subpage-hero">
        <div className="ht-container">
          <h1>Terms &amp; Conditions</h1>
          <p>
            Terms governing access to and use of the {SITE_CONFIG.brandName} PG &amp; Hostel
            Management SaaS platform operated by {SITE_CONFIG.companyName}.
          </p>
        </div>
      </section>

      <section className="ht-section">
        <div className="ht-container">
          <article className="ht-doc-card">
            <h2>1. Scope of Service</h2>
            <p>
              {SITE_CONFIG.companyName} (“HostTech”, “we”, “our”) provides a cloud-based Paying Guest
              (PG) and hostel management Software-as-a-Service (SaaS) platform accessible via web
              and mobile applications. HostTech enables PG owners and authorized staff to manage
              properties, room capacity, resident records, utility billing, rent tracking,
              maintenance tickets, and operational reports.
            </p>

            <h2>2. Subscription Fees &amp; SaaS Billing Model</h2>
            <ul>
              <li>
                PG owners and operators pay HostTech recurring subscription fees (Monthly or Yearly
                billing cycles across Starter, Growth, or Pro Enterprise tiers) strictly for
                licensing and using the HostTech software workspace.
              </li>
              <li>
                Subscription payments during PG workspace onboarding and plan renewals are
                processed securely through Razorpay in Indian Rupees (INR).
              </li>
              <li>
                Access to active workspace features depends on maintaining an active or valid trial
                subscription status within the applicable property and room limits of the chosen
                plan.
              </li>
            </ul>

            <h2>3. Tenant Rent Payments &amp; Non-Intermediation</h2>
            <p>
              <strong>HostTech is software only and does not collect, hold, escrow, or settle
              tenant rent or security deposit funds on behalf of PG owners.</strong> All rent and
              security deposit payments are settled directly between residents and their PG owner
              using the PG owner’s configured bank account, UPI ID, or direct cash handover. PG
              owners are solely responsible for verifying tenant payment proofs and issuing official
              receipts.
            </p>

            <h2>4. User Accounts &amp; Acceptable Use</h2>
            <ul>
              <li>
                Account holders must provide accurate owner, property, bank/UPI display, and
                resident information and safeguard their login credentials.
              </li>
              <li>
                Users must not upload unlawful content, falsify payment references, attempt to access
                another organization’s workspace data, or disrupt platform security.
              </li>
              <li>
                PG owners are responsible for obtaining appropriate consent from their residents
                before storing identity proofs and stay records within HostTech.
              </li>
            </ul>

            <h2>5. Suspension &amp; Termination</h2>
            <p>
              HostTech reserves the right to suspend or restrict workspace access for overdue
              subscription fees, fraudulent activity, or material breach of these Terms.
            </p>

            <h2>6. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by applicable law, {SITE_CONFIG.companyName} shall not
              be liable for indirect or consequential damages, disputes between PG owners and
              residents, or errors arising from inaccurate data entered by workspace users.
            </p>

            <h2>7. Contact for Questions</h2>
            <p>
              Questions regarding these Terms &amp; Conditions may be directed to{' '}
              <a href={`mailto:${SITE_CONFIG.supportEmail}`} style={{ color: '#25565d', fontWeight: 700 }}>
                {SITE_CONFIG.supportEmail}
              </a>.
            </p>
          </article>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Terms;
