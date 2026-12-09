import React from 'react';
import { PublicLayout } from '../../components/PublicLayout';
import { SITE_CONFIG } from '../../config/site';

const Privacy: React.FC = () => {
  return (
    <PublicLayout>
      <section className="ht-subpage-hero">
        <div className="ht-container">
          <h1>Privacy Policy</h1>
          <p>
            How {SITE_CONFIG.companyName} collects, uses, stores, and protects account, property,
            KYC, and subscription billing information on {SITE_CONFIG.brandName}.
          </p>
        </div>
      </section>

      <section className="ht-section">
        <div className="ht-container">
          <article className="ht-doc-card">
            <h2>1. Information We Collect</h2>
            <ul>
              <li>
                <strong>PG Owner &amp; Staff Account Data:</strong> Name, email address, phone
                number, encrypted password hashes, property address, room configurations, and
                owner-supplied bank/UPI display details used for resident rent invoices.
              </li>
              <li>
                <strong>Resident &amp; Stay Records:</strong> Information entered by PG owners or
                residents, including name, contact details, emergency contacts, room allocations,
                rent/deposit records, complaint tickets, and uploaded identity proofs (such as
                Aadhaar or PAN documents).
              </li>
              <li>
                <strong>Subscription Transaction Metadata:</strong> Razorpay Order IDs, Payment
                IDs, plan tier, billing cycle, and payment status required to verify and activate PG
                owner SaaS subscriptions.
              </li>
            </ul>

            <h2>2. Sensitive Financial Data Handling</h2>
            <p>
              HostTech never collects, processes, or stores debit/credit card numbers, CVV codes,
              net-banking passwords, or UPI PINs. Online PG owner subscription checkouts are handled
              directly inside Razorpay’s PCI-DSS compliant Checkout environment, and tenant UPI
              intent links open directly inside the tenant’s installed UPI application.
            </p>

            <h2>3. How We Use Information</h2>
            <ul>
              <li>To provision and isolate each PG organization’s web and mobile workspace.</li>
              <li>
                To authenticate owners, staff, and residents and enforce strict role- and
                organization-scoped access controls.
              </li>
              <li>
                To deliver transactional welcome emails, rent reminders, and payment receipt
                confirmations via our configured SMTP provider.
              </li>
              <li>To process and verify HostTech SaaS subscription orders and renewals.</li>
            </ul>

            <h2>4. Data Sharing &amp; Access Isolation</h2>
            <p>
              We do not sell user personal data. Workspace data is scoped strictly so PG owners and
              residents access only records belonging to their authorized organization. Data may be
              processed by essential infrastructure providers (cloud hosting, MongoDB Atlas database
              services, Brevo SMTP email delivery, and Razorpay for PG owner subscription
              transactions).
            </p>

            <h2>5. Data Retention &amp; Contact</h2>
            <p>
              Account and financial audit records are retained for as long as an organization
              maintains an account or as required for accounting and legal compliance. To request
              account assistance or data privacy clarification, email{' '}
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

export default Privacy;
