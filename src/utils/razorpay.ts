export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
    method?: 'upi' | 'card' | 'netbanking' | 'wallet';
  };
  config?: {
    display?: {
      blocks?: Record<
        string,
        {
          name: string;
          instruments: Array<{ method: string; flows?: string[]; apps?: string[] }>;
        }
      >;
      sequence?: string[];
      preferences?: {
        show_default_blocks?: boolean;
      };
    };
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    backdropclose?: boolean;
  };
  handler: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
}

/**
 * Prioritizes UPI (PhonePe, Google Pay, Paytm, BHIM & QR) alongside Card, Netbanking, and Wallets
 * in Razorpay Standard Checkout when UPI is enabled on the merchant account.
 */
export const HOSTTECH_RAZORPAY_DISPLAY_CONFIG: NonNullable<RazorpayCheckoutOptions['config']> = {
  display: {
    blocks: {
      upi: {
        name: 'Pay with UPI (PhonePe, GPay, Paytm)',
        instruments: [
          {
            method: 'upi',
          },
        ],
      },
      other: {
        name: 'Cards, Netbanking & Wallets',
        instruments: [
          { method: 'card' },
          { method: 'netbanking' },
          { method: 'wallet' },
        ],
      },
    },
    sequence: ['block.upi', 'block.other'],
    preferences: {
      show_default_blocks: true,
    },
  },
};

export function normalizeRazorpayContact(contact?: string): string {
  const digits = String(contact || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(-10);
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => {
      open: () => void;
      close?: () => void;
      on: (event: string, callback: (resp: any) => void) => void;
    };
  }
}

let scriptLoadPromise: Promise<boolean> | null = null;

/**
 * Dynamically loads Razorpay standard checkout.js once and caches the result.
 * Works on Web, PWA, and Capacitor WebViews with network access.
 */
export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') {
    return Promise.resolve(false);
  }
  if (window.Razorpay) {
    return Promise.resolve(true);
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => {
        scriptLoadPromise = null;
        resolve(false);
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      scriptLoadPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptLoadPromise;
}
