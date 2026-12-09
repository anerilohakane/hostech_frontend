export interface PublicPlan {
  planId: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  maxProperties: number;
  maxRooms: number;
  features: string[];
  trialDays?: number;
  isPopular?: boolean;
}

export const SITE_CONFIG = {
  brandName: 'HostTech',
  companyName: 'HostTech Solutions',
  tagline: 'Smart PG & Hostel Management SaaS Platform',
  supportEmail: 'hosttech.am.solutions1904@gmail.com',
  backendBaseUrl: 'https://hosttechbackend.vercel.app',
  /**
   * Populate legalEntityName, registeredAddress, and supportPhone once finalized
   * for Razorpay KYC submission so all Contact & Legal pages update automatically.
   */
  legalEntityName: '',
  registeredAddress: '',
  supportPhone: '',
};

/**
 * Authoritative fallback matching backend DEFAULT_SUBSCRIPTION_PLANS in
 * pgappbackend/lib/subscriptionPlans.ts. Live prices are fetched dynamically from
 * GET /api/subscriptions/plans when the backend is reachable.
 */
export const DEFAULT_PUBLIC_PLANS: PublicPlan[] = [
  {
    planId: 'starter',
    name: 'Starter Plan',
    priceMonthly: 999,
    priceYearly: 9999,
    maxProperties: 1,
    maxRooms: 15,
    features: [
      'Up to 15 Rooms',
      '1 PG Property',
      'Online Rent Tracking',
      'Resident Mobile Portal',
      'Digital Rent Receipts & Reports',
    ],
    trialDays: 14,
  },
  {
    planId: 'growth',
    name: 'Growth Plan',
    priceMonthly: 1999,
    priceYearly: 19999,
    maxProperties: 3,
    maxRooms: 50,
    features: [
      'Up to 50 Rooms',
      'Up to 3 Properties',
      'Automated Rent Reminders',
      'KYC & Document Verification',
      'Complaint Ticket System',
      'Staff Role Management',
    ],
    trialDays: 14,
    isPopular: true,
  },
  {
    planId: 'pro',
    name: 'Pro Enterprise',
    priceMonthly: 3499,
    priceYearly: 34999,
    maxProperties: 10,
    maxRooms: 200,
    features: [
      'Up to 200 Rooms',
      'Up to 10 Properties',
      'Custom Branding & Invoicing',
      'Advance Financial Analytics',
      'Priority HostTech Support',
      'Dedicated Account Manager',
    ],
    trialDays: 14,
  },
];

export const PUBLIC_NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Pricing', path: '/pricing' },
  { label: 'Contact', path: '/contact' },
];

export const POLICY_LINKS = [
  { label: 'Terms & Conditions', path: '/terms' },
  { label: 'Privacy Policy', path: '/privacy' },
  { label: 'Refund & Cancellation Policy', path: '/refund-policy' },
];
