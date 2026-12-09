import React, { useState } from 'react';
import { IonContent, IonIcon, IonPage } from '@ionic/react';
import { Link, useLocation } from 'react-router-dom';
import {
  arrowForwardOutline,
  closeOutline,
  mailOutline,
  menuOutline,
} from 'ionicons/icons';
import { useAuth } from '../context/AuthContext';
import { POLICY_LINKS, PUBLIC_NAV_LINKS, SITE_CONFIG } from '../config/site';
import './PublicSite.css';

interface PublicLayoutProps {
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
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
    <IonPage className="ht-public-page">
      <IonContent fullscreen>
        <div className="ht-pub-shell">
          <header className="ht-pub-nav-wrap">
            <div className="ht-pub-nav">
              <Link to="/" className="ht-pub-brand" onClick={() => setMobileOpen(false)}>
                <span className="ht-pub-brand-mark" aria-hidden="true">H</span>
                <span>
                  Host<span className="gold">Tech</span>
                </span>
              </Link>

              <nav className="ht-pub-links" aria-label="Primary navigation">
                {PUBLIC_NAV_LINKS.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`ht-pub-link ${location.pathname === item.path ? 'active' : ''}`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div className="ht-pub-actions">
                {dashboardPath ? (
                  <Link to={dashboardPath} className="ht-btn-outline">
                    Open Dashboard
                  </Link>
                ) : (
                  <Link to="/login" className="ht-btn-outline">
                    Login
                  </Link>
                )}
                <Link to="/register-pg" className="ht-btn-primary">
                  Register PG
                  <IonIcon icon={arrowForwardOutline} />
                </Link>
              </div>

              <button
                type="button"
                className="ht-mobile-toggle"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              >
                <IonIcon icon={mobileOpen ? closeOutline : menuOutline} />
              </button>
              <Link
                to={dashboardPath || '/login'}
                className="ht-mobile-login-skip"
                style={{
                  textDecoration: 'none',
                  fontSize: '12px',
                  fontWeight: 800,
                  color: '#25565d',
                  background: '#e5f0ed',
                  padding: '7px 11px',
                  borderRadius: '9px',
                }}
              >
                {dashboardPath ? 'App' : 'Skip → Login'}
              </Link>
            </div>

            <div className={`ht-mobile-drawer ${mobileOpen ? 'open' : ''}`}>
              {PUBLIC_NAV_LINKS.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`ht-pub-link ${location.pathname === item.path ? 'active' : ''}`}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <Link
                  to={dashboardPath || '/login'}
                  className="ht-btn-outline"
                  style={{ flex: 1 }}
                  onClick={() => setMobileOpen(false)}
                >
                  {dashboardPath ? 'Dashboard' : 'Login'}
                </Link>
                <Link
                  to="/register-pg"
                  className="ht-btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => setMobileOpen(false)}
                >
                  Register PG
                </Link>
              </div>
            </div>
          </header>

          <main className="ht-pub-main">{children}</main>

          <footer className="ht-pub-footer">
            <div className="ht-container">
              <div className="ht-footer-grid">
                <div className="ht-footer-col">
                  <div className="ht-pub-brand" style={{ color: '#ffffff', marginBottom: '12px' }}>
                    <span className="ht-pub-brand-mark" aria-hidden="true">H</span>
                    <span>
                      Host<span className="gold">Tech</span>
                    </span>
                  </div>
                  <p style={{ fontSize: '13px', lineHeight: 1.65, color: '#b4c9c6', margin: '0 0 12px' }}>
                    B2B SaaS platform for Paying Guest (PG) and hostel operators to manage properties,
                    rooms, resident onboarding, rent records, and maintenance operations.
                  </p>
                  <p style={{ fontSize: '12px', lineHeight: 1.55, color: '#9ab3b0', margin: 0 }}>
                    Billing notice: PG owners pay HostTech software subscription fees. HostTech does not
                    collect or hold tenant rent on behalf of PG owners.
                  </p>
                </div>

                <div className="ht-footer-col">
                  <h4>Platform</h4>
                  {PUBLIC_NAV_LINKS.map((item) => (
                    <Link key={item.path} to={item.path}>
                      {item.label}
                    </Link>
                  ))}
                  <Link to="/login">Portal Login</Link>
                  <Link to="/register-pg">Register Your PG</Link>
                </div>

                <div className="ht-footer-col">
                  <h4>Legal & Policies</h4>
                  {POLICY_LINKS.map((item) => (
                    <Link key={item.path} to={item.path}>
                      {item.label}
                    </Link>
                  ))}
                </div>

                <div className="ht-footer-col">
                  <h4>Contact</h4>
                  <p style={{ fontSize: '13px', color: '#e6efed', margin: '0 0 8px', fontWeight: 700 }}>
                    {SITE_CONFIG.companyName}
                  </p>
                  <a
                    href={`mailto:${SITE_CONFIG.supportEmail}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <IonIcon icon={mailOutline} />
                    <span>{SITE_CONFIG.supportEmail}</span>
                  </a>
                  {SITE_CONFIG.supportPhone && (
                    <p style={{ fontSize: '13px', color: '#d6e3e1', margin: '6px 0' }}>
                      Phone: {SITE_CONFIG.supportPhone}
                    </p>
                  )}
                  {SITE_CONFIG.registeredAddress && (
                    <p style={{ fontSize: '12px', color: '#9ab3b0', margin: '6px 0 0', lineHeight: 1.5 }}>
                      {SITE_CONFIG.registeredAddress}
                    </p>
                  )}
                </div>
              </div>

              <div className="ht-footer-bottom">
                <span>&copy; {new Date().getFullYear()} {SITE_CONFIG.companyName}. All rights reserved.</span>
                <span>Smart PG &amp; Hostel Management SaaS</span>
              </div>
            </div>
          </footer>
        </div>
      </IonContent>
    </IonPage>
  );
};
