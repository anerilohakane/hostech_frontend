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
  },
];
