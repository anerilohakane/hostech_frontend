import React, { useEffect, useState } from 'react';
import { IonIcon } from '@ionic/react';
import { Link } from 'react-router-dom';
import { arrowForwardOutline, checkmarkCircleOutline } from 'ionicons/icons';
import { subscriptionService } from '../services';
import { DEFAULT_PUBLIC_PLANS, PublicPlan } from '../config/site';

interface PricingSectionProps {
  compactHeading?: boolean;
}

export const PricingSection: React.FC<PricingSectionProps> = ({ compactHeading = false }) => {
  const [plans, setPlans] = useState<PublicPlan[]>(DEFAULT_PUBLIC_PLANS);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [loadedFromApi, setLoadedFromApi] = useState(false);

  useEffect(() => {
    let mounted = true;
    subscriptionService
      .getPlans()
      .then((apiPlans: any[]) => {
        if (!mounted || !Array.isArray(apiPlans) || apiPlans.length === 0) return;
        const normalized: PublicPlan[] = apiPlans
          .filter((p) => p && p.isActive !== false && p.planId !== 'test')
          .sort((a, b) => Number(a.priceMonthly || 0) - Number(b.priceMonthly || 0))
          .map((p) => ({
            planId: p.planId,
            name: p.name,
            priceMonthly: Number(p.priceMonthly),
            priceYearly: Number(p.priceYearly),
            maxProperties: Number(p.maxProperties || 1),
            maxRooms: Number(p.maxRooms || 15),
            features: Array.isArray(p.features) ? p.features : [],
            trialDays: Number(p.trialDays || 14),
            isPopular: p.planId === 'growth',
          }));
        if (normalized.length > 0) {
          setPlans(normalized);
          setLoadedFromApi(true);
        }
      })
      .catch(() => {
        // Fallback keeps exact DEFAULT_SUBSCRIPTION_PLANS configured in backend
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div>
      {!compactHeading && (
        <div className="ht-sec-head center">
          <span className="ht-sec-kicker">SUBSCRIPTION PRICING</span>
          <h2 className="ht-sec-title">Simple SaaS plans for PG &amp; hostel operators</h2>
          <p className="ht-sec-desc">
            PG owners pay a flat software subscription fee to HostTech based on room &amp; property
            capacity. Zero commissions on your tenant rent.
          </p>
        </div>
      )}

      <div style={{ textAlign: 'center' }}>
        <div className="ht-billing-switch" role="group" aria-label="Billing cycle toggle">
          <button
            type="button"
            className={`ht-billing-btn ${billingCycle === 'monthly' ? 'active' : ''}`}
            onClick={() => setBillingCycle('monthly')}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            className={`ht-billing-btn ${billingCycle === 'yearly' ? 'active' : ''}`}
            onClick={() => setBillingCycle('yearly')}
          >
            Yearly Billing
            <span
              style={{
                fontSize: '10px',
                fontWeight: 800,
                background: billingCycle === 'yearly' ? '#f2c982' : '#d5e5e1',
                color: '#193235',
                padding: '2px 7px',
                borderRadius: '999px',
              }}
            >
              SAVE ~17%
            </span>
          </button>
        </div>
      </div>

      <div className="ht-grid-3">
        {plans.map((plan) => {
          const price = billingCycle === 'yearly' ? plan.priceYearly : plan.priceMonthly;
          const isPopular = Boolean(plan.isPopular || plan.planId === 'growth');
          return (
            <article key={plan.planId} className={`ht-price-card ${isPopular ? 'popular' : ''}`}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '20px', fontFamily: "'Manrope', sans-serif", fontWeight: 800, color: '#18363a' }}>
                    {plan.name}
                  </h3>
                  {isPopular && (
                    <span
                      style={{
                        background: '#326d75',
                        color: '#ffffff',
                        fontSize: '10px',
                        fontWeight: 800,
                        padding: '4px 9px',
                        borderRadius: '999px',
                        letterSpacing: '0.06em',
                      }}
                    >
                      POPULAR
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', margin: '12px 0 4px' }}>
                  <strong style={{ fontSize: '34px', fontFamily: "'Manrope', sans-serif", fontWeight: 800, color: '#25565d' }}>
                    ₹{price.toLocaleString('en-IN')}
                  </strong>
                  <span style={{ fontSize: '13px', color: '#617476', fontWeight: 600 }}>
                    / {billingCycle === 'yearly' ? 'year' : 'month'}
                  </span>
                </div>

                <p style={{ fontSize: '12px', color: '#546668', margin: '0 0 16px' }}>
                  Up to <strong>{plan.maxProperties}</strong> {plan.maxProperties === 1 ? 'Property' : 'Properties'} • Up to{' '}
                  <strong>{plan.maxRooms}</strong> Rooms
                </p>

                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', display: 'grid', gap: '9px' }}>
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '13px', color: '#334648' }}
                    >
                      <IonIcon
                        icon={checkmarkCircleOutline}
                        style={{ color: '#326d75', fontSize: '17px', flexShrink: 0, marginTop: '1px' }}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link to="/register-pg" className={isPopular ? 'ht-btn-primary' : 'ht-btn-outline'} style={{ width: '100%' }}>
                <span>Get Started with {plan.name.replace(' Plan', '')}</span>
                <IonIcon icon={arrowForwardOutline} />
              </Link>
            </article>
          );
        })}
      </div>

      <p style={{ textAlign: 'center', fontSize: '12px', color: '#617476', marginTop: '18px' }}>
        {loadedFromApi ? 'Live subscription plans loaded from HostTech.' : 'Standard HostTech SaaS subscription pricing in INR.'} Subscription payments are billed securely via Razorpay during workspace onboarding and renewal.
      </p>
    </div>
  );
};
