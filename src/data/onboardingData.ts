export type OnboardingVisualKind =
  | 'welcome'
  | 'properties'
  | 'residents'
  | 'payments'
  | 'operations';

export interface OnboardingMiniHighlight {
  icon: 'shield' | 'flash' | 'trending' | 'bed' | 'people' | 'card' | 'receipt' | 'construct';
  line1: string;
  line2: string;
}

export interface OnboardingDetailFeature {
  label: string;
  value: string;
}

export interface OnboardingDetailInfo {
  badge: string;
  heading: string;
  summary: string;
  features: OnboardingDetailFeature[];
  points: string[];
}

export interface OnboardingSlideData {
  id: OnboardingVisualKind;
  stepNumber: number;
  eyebrow: string;
  titlePrefix: string;
  titleAccent: string;
  title: string;
  subtitle: string;
  highlights: [OnboardingMiniHighlight, OnboardingMiniHighlight, OnboardingMiniHighlight];
  ctaLabel: string;
  isFinal?: boolean;
  details: OnboardingDetailInfo;
}

export const ONBOARDING_SLIDES: OnboardingSlideData[] = [
  {
    id: 'welcome',
    stepNumber: 1,
    eyebrow: 'PG & Hostel Management Platform',
    titlePrefix: 'Welcome to ',
    titleAccent: 'HostTech',
    title: 'Welcome to HostTech',
    subtitle: 'Your PG, Hostel & Tenant Management Partner',
    highlights: [
      { icon: 'shield', line1: 'Secure', line2: '& Reliable' },
      { icon: 'flash', line1: 'Easy', line2: 'Management' },
      { icon: 'trending', line1: 'Grow Your', line2: 'Business' },
    ],
    ctaLabel: 'Continue →',
    details: {
      badge: 'PG & Hostel Management SaaS',
      heading: 'What HostTech Offers',
      summary:
        'A unified mobile and web platform built for PG owners, hostel operators, and residents to manage properties, rooms, tenants, and rent records in one place.',
      features: [
        { label: 'Owner Workspace', value: 'Properties, Rooms & Tenants' },
        { label: 'Resident Portal', value: 'Stay, Bills & Rent Receipts' },
        { label: 'Rent Collection', value: 'Direct Owner UPI Intent' },
        { label: 'Support & Audits', value: 'Complaints & Excel Reports' },
      ],
      points: [
        'Multi-property PG management with AC / Non-AC rooms and bed-level allocation',
        'Digital tenant onboarding with login emails, KYC vault, deposits, and pending dues',
        'Flexible owner-configured billing cycles (monthly, half-yearly, yearly) & light bills',
      ],
    },
  },
  {
    id: 'properties',
    stepNumber: 2,
    eyebrow: 'Multi-Property & Room Console',
    titlePrefix: 'Your Properties, ',
    titleAccent: 'One Place',
    title: 'Your Properties, One Place',
    subtitle: 'Manage PG rooms, bed capacity, and live occupancy effortlessly',
    highlights: [
      { icon: 'bed', line1: 'Room', line2: 'Capacity' },
      { icon: 'flash', line1: 'Instant', line2: 'Availability' },
      { icon: 'trending', line1: 'Live', line2: 'Occupancy' },
    ],
    ctaLabel: 'Continue →',
    details: {
      badge: 'Owner & Manager Console',
      heading: 'Property & Room Management',
      summary:
        'Structure every PG branch, floor, and room dynamically without spreadsheets or manual registers.',
      features: [
        { label: 'Multi-Property', value: 'Isolated Owner Workspaces' },
        { label: 'Room Types', value: 'AC / Non-AC & Sharing Setup' },
        { label: 'Utility Billing', value: 'Per-Room Electricity Bills' },
        { label: 'Owner Profile', value: 'Bank, UPI & Subscription Info' },
      ],
      points: [
        'Create properties and configure single, twin, or multi-sharing room capacities',
        'View room-wise resident assignments dynamically as tenants check in or check out',
        'Keep each PG owner’s properties, rooms, and tenants strictly private to their account',
      ],
    },
  },
  {
    id: 'residents',
    stepNumber: 3,
    eyebrow: 'Digital Resident Directory',
    titlePrefix: 'Every Resident, ',
    titleAccent: 'Organized',
    title: 'Every Resident, Organized',
    subtitle: 'Handle tenant onboarding, KYC records, and check-ins seamlessly',
    highlights: [
      { icon: 'people', line1: 'Tenant', line2: 'Profiles' },
      { icon: 'shield', line1: 'Digital', line2: 'KYC Vault' },
      { icon: 'flash', line1: 'Fast', line2: 'Check-In' },
    ],
    ctaLabel: 'Continue →',
    details: {
      badge: 'Tenant Lifecycle',
      heading: 'Resident Onboarding & KYC',
      summary:
        'Onboard new residents cleanly and keep identity records, deposits, and move-out history accessible anytime.',
      features: [
        { label: 'Auto Credentials', value: 'Welcome & Login Emails' },
        { label: 'KYC Documents', value: 'Aadhaar, PAN & Agreements' },
        { label: 'Upfront Dues', value: 'Rent, Deposit & Pending Split' },
        { label: 'Resident View', value: 'Room, Docs & Profile Access' },
      ],
      points: [
        'Record upfront rent paid, security deposit paid, and any remaining pending balance',
        'Email onboarding breakdowns and Resident Portal login credentials automatically',
        'Track active residents and full historical records after check-out',
      ],
    },
  },
  {
    id: 'payments',
    stepNumber: 4,
    eyebrow: 'Automated Rent & Deposits',
    titlePrefix: 'Stay on Top of ',
    titleAccent: 'Every Payment',
    title: 'Stay on Top of Every Payment',
    subtitle: 'Track rent cycles, deposits, direct UPI payments, and receipts',
    highlights: [
      { icon: 'card', line1: 'Direct', line2: 'UPI Rent' },
      { icon: 'shield', line1: 'Security', line2: 'Deposits' },
      { icon: 'receipt', line1: 'Instant', line2: 'Receipts' },
    ],
    ctaLabel: 'Continue →',
    details: {
      badge: 'Billing & Rent Tracking',
      heading: 'Rent Cycles & Direct Payments',
      summary:
        'Streamline rent tracking between PG owners and residents with transparent payment logs and verification.',
      features: [
        { label: 'Owner Cycles', value: 'Monthly, Quarterly & Yearly' },
        { label: 'Tenant Rent Pay', value: 'UPI Intent to Owner UPI ID' },
        { label: 'Verification', value: 'Owner Review & Status Logs' },
        { label: 'SaaS Plans', value: 'Razorpay Owner Subscriptions' },
      ],
      points: [
        'Owners choose each resident’s payment plan (Monthly, Half-Yearly, or Yearly)',
        'Residents see exact dynamic dues including room rent and shared electricity charges',
        'Track pending, verified, and completed payments with complete history per tenant',
      ],
    },
  },
  {
    id: 'operations',
    stepNumber: 5,
    eyebrow: 'Operations & Analytics',
    titlePrefix: 'Everything Under ',
    titleAccent: 'Control',
    title: 'Everything Under Control',
    subtitle: 'Resolve maintenance tickets and export PG reports from anywhere',
    highlights: [
      { icon: 'construct', line1: 'Ticket', line2: 'Tracking' },
      { icon: 'trending', line1: 'Excel', line2: 'Reports' },
      { icon: 'shield', line1: 'Always', line2: 'Synced' },
    ],
    ctaLabel: 'Get Started →',
    isFinal: true,
    details: {
      badge: 'Daily Operations',
      heading: 'Complaints, Alerts & Exports',
      summary:
        'Stay responsive to resident requests and export clean accounting reports anytime.',
      features: [
        { label: 'Complaint Desk', value: 'Raise & Track Issue Status' },
        { label: 'Rent Reminders', value: 'Due-Date & Expiry Alerts' },
        { label: 'Excel Exports', value: 'Monthly Audit (.xlsx) Sheets' },
        { label: 'Notifications', value: 'Push & In-App Updates' },
      ],
      points: [
        'Residents submit room or maintenance issues directly from their mobile app',
        'Owners update resolution status and download monthly Excel reports for audits',
        'Subscription expiry alerts remind owners ahead of renewal to avoid downtime',
      ],
    },
  },
];
