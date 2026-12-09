export type OnboardingVisualKind =
  | 'welcome'
  | 'properties'
  | 'residents'
  | 'payments'
  | 'operations';

export interface OnboardingSlideData {
  id: OnboardingVisualKind;
  stepNumber: number;
  eyebrow: string;
  title: string;
  subtitle?: string;
  description: string;
  ctaLabel: string;
  isFinal?: boolean;
}

export const ONBOARDING_SLIDES: OnboardingSlideData[] = [
  {
    id: 'welcome',
    stepNumber: 1,
    eyebrow: 'PG & Hostel SaaS Platform',
    title: 'Welcome to HostTech',
    subtitle: 'Your PG. Your Space. Simplified.',
    description:
      'One smart platform to manage PG properties, residents, payments and everyday operations.',
    ctaLabel: 'Continue →',
  },
  {
    id: 'properties',
    stepNumber: 2,
    eyebrow: 'Properties & Rooms',
    title: 'Your Properties, One Place',
    description:
      'Manage multiple PG properties, rooms, room capacity, occupancy and room configurations effortlessly.',
    ctaLabel: 'Continue →',
  },
  {
    id: 'residents',
    stepNumber: 3,
    eyebrow: 'Residents & KYC',
    title: 'Every Resident, Organized',
    description:
      'Manage resident onboarding, tenant profiles, KYC records, check-in, check-out and resident information.',
    ctaLabel: 'Continue →',
  },
  {
    id: 'payments',
    stepNumber: 4,
    eyebrow: 'Rent & Receipts',
    title: 'Stay on Top of Every Payment',
    description:
      'Track rent, deposits, payment history, receipts and recurring rental records with ease.',
    ctaLabel: 'Continue →',
  },
  {
    id: 'operations',
    stepNumber: 5,
    eyebrow: 'Operations & Reports',
    title: 'Everything Under Control',
    description:
      'Manage maintenance requests, generate reports and handle your PG operations from anywhere.',
    ctaLabel: 'Get Started →',
    isFinal: true,
  },
];
