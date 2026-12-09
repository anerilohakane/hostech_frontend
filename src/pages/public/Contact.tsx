import React, { useState } from 'react';
import { IonIcon } from '@ionic/react';
import {
  businessOutline,
  callOutline,
  locationOutline,
  mailOutline,
  sendOutline,
} from 'ionicons/icons';
import { PublicLayout } from '../../components/PublicLayout';
import { SITE_CONFIG } from '../../config/site';

const Contact: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('HostTech SaaS Subscription Inquiry');
  const [message, setMessage] = useState('');

  const handleComposeEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const bodyLines = [
      `Name: ${name || 'N/A'}`,
      `Reply Email: ${email || 'N/A'}`,
      '',
      message || 'Hello HostTech Support Team,',
    ].join('\n');
    const mailtoUrl = `mailto:${SITE_CONFIG.supportEmail}?subject=${encodeURIComponent(
      subject || 'HostTech Inquiry'
    )}&body=${encodeURIComponent(bodyLines)}`;
    window.location.href = mailtoUrl;
  };

  return (
    <PublicLayout>
      <section className="ht-subpage-hero">
        <div className="ht-container">
          <h1>Contact {SITE_CONFIG.brandName}</h1>
          <p>
            Reach our support team for PG workspace onboarding assistance, SaaS subscription
            billing queries, or account support.
          </p>
        </div>
      </section>

      <section className="ht-section">
        <div className="ht-container ht-grid-2">
          <div className="ht-doc-card">
            <h2>Official Support Information</h2>
            <p>
              For software subscription support, billing inquiries, privacy requests, or refund
              requests related to HostTech SaaS plans, contact us using the official channels
              configured for {SITE_CONFIG.companyName}:
            </p>

            <div style={{ display: 'grid', gap: '16px', marginTop: '20px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div className="ht-icon-badge" style={{ marginBottom: 0, flexShrink: 0 }}>
                  <IonIcon icon={businessOutline} />
                </div>
                <div>
                  <strong style={{ display: 'block', color: '#18363a', fontSize: '14px' }}>
                    Organization Name
                  </strong>
                  <span style={{ color: '#465b5d', fontSize: '14px' }}>
                    {SITE_CONFIG.legalEntityName || SITE_CONFIG.companyName}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div className="ht-icon-badge" style={{ marginBottom: 0, flexShrink: 0 }}>
                  <IonIcon icon={mailOutline} />
                </div>
                <div>
                  <strong style={{ display: 'block', color: '#18363a', fontSize: '14px' }}>
                    Support &amp; Billing Email
                  </strong>
                  <a
                    href={`mailto:${SITE_CONFIG.supportEmail}`}
                    style={{ color: '#25565d', fontWeight: 700, fontSize: '14px', textDecoration: 'none' }}
                  >
                    {SITE_CONFIG.supportEmail}
                  </a>
                </div>
              </div>

              {SITE_CONFIG.supportPhone && (
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <div className="ht-icon-badge" style={{ marginBottom: 0, flexShrink: 0 }}>
                    <IonIcon icon={callOutline} />
                  </div>
                  <div>
                    <strong style={{ display: 'block', color: '#18363a', fontSize: '14px' }}>
                      Support Phone
                    </strong>
                    <span style={{ color: '#465b5d', fontSize: '14px' }}>{SITE_CONFIG.supportPhone}</span>
                  </div>
                </div>
              )}

              {SITE_CONFIG.registeredAddress && (
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <div className="ht-icon-badge" style={{ marginBottom: 0, flexShrink: 0 }}>
                    <IonIcon icon={locationOutline} />
                  </div>
                  <div>
                    <strong style={{ display: 'block', color: '#18363a', fontSize: '14px' }}>
                      Registered Office Address
                    </strong>
                    <span style={{ color: '#465b5d', fontSize: '14px' }}>{SITE_CONFIG.registeredAddress}</span>
                  </div>
                </div>
              )}
            </div>

            <div
              style={{
                marginTop: '24px',
                padding: '14px',
                background: '#edf5f4',
                borderRadius: '12px',
                border: '1px solid #cfe2de',
                fontSize: '13px',
                lineHeight: 1.6,
                color: '#254a4f',
              }}
            >
              <strong>Note for Hostel Residents:</strong> For room allocation, rent proof
              verification, or maintenance issues at your PG, please log in to your Resident
              Portal or contact your PG owner directly. HostTech provides the management software
              and does not collect tenant rent on behalf of PG operators.
            </div>
          </div>

          <div className="ht-doc-card">
            <h2>Send an Email Inquiry</h2>
            <p>
              Fill out the details below to open a pre-filled email addressed to{' '}
              <strong>{SITE_CONFIG.supportEmail}</strong>.
            </p>

            <form onSubmit={handleComposeEmail} style={{ display: 'grid', gap: '14px', marginTop: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#3b4e50', marginBottom: '6px' }}>
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  style={{
                    width: '100%',
                    padding: '11px 13px',
                    borderRadius: '10px',
                    border: '1.5px solid #d5dfdc',
                    background: '#f9fbfa',
                    fontSize: '14px',
                    color: '#18363a',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#3b4e50', marginBottom: '6px' }}>
                  Your Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  style={{
                    width: '100%',
                    padding: '11px 13px',
                    borderRadius: '10px',
                    border: '1.5px solid #d5dfdc',
                    background: '#f9fbfa',
                    fontSize: '14px',
                    color: '#18363a',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#3b4e50', marginBottom: '6px' }}>
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '11px 13px',
                    borderRadius: '10px',
                    border: '1.5px solid #d5dfdc',
                    background: '#f9fbfa',
                    fontSize: '14px',
                    color: '#18363a',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#3b4e50', marginBottom: '6px' }}>
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe how our team can help..."
                  style={{
                    width: '100%',
                    padding: '11px 13px',
                    borderRadius: '10px',
                    border: '1.5px solid #d5dfdc',
                    background: '#f9fbfa',
                    fontSize: '14px',
                    color: '#18363a',
                    resize: 'vertical',
                  }}
                />
              </div>

              <button type="submit" className="ht-btn-primary" style={{ padding: '12px 18px', fontSize: '14px' }}>
                <IonIcon icon={sendOutline} />
                <span>Compose Email to Support</span>
              </button>
            </form>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Contact;
