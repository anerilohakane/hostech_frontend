import { Capacitor, registerPlugin } from '@capacitor/core';

export interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayFailurePayload {
  cancelled: boolean;
  code: string;
  description: string;
  payment_id?: string;
}

interface RazorpayNativePlugin {
  open(options: Record<string, unknown>): Promise<RazorpaySuccessPayload>;
}

const RazorpayNative = registerPlugin<RazorpayNativePlugin>('RazorpayNative');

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
    },
    sequence: ['block.upi'],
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

function shouldUseNativeAndroidRazorpay(): boolean {
  return (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() === 'android' &&
    Capacitor.isPluginAvailable('RazorpayNative')
  );
}

/**
 * Ensures either the Native Android Razorpay SDK or Web checkout.js is ready
 * before creating a backend Razorpay order.
 */
export async function ensureRazorpayCheckoutReady(): Promise<boolean> {
  if (shouldUseNativeAndroidRazorpay()) {
    return true;
  }
  return loadRazorpayCheckoutScript();
}

export interface HostTechCheckoutLaunchParams {
  key: string;
  amount: number;
  currency?: string;
  name?: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  themeColor?: string;
  onBeforeOpen?: () => void;
  onSuccess: (response: RazorpaySuccessPayload) => Promise<void> | void;
  onDismiss: () => void;
  onFailure: (failure: RazorpayFailurePayload) => void;
}

/**
 * Opens Razorpay Checkout using the official Native Android SDK inside Capacitor APK
 * (so PhonePe, Google Pay, Paytm, BHIM UPI Intent works natively) and falls back
 * to Razorpay Web checkout.js on browsers.
 */
export async function openHostTechRazorpayCheckout(
  params: HostTechCheckoutLaunchParams
): Promise<void> {
  const prefillContact = normalizeRazorpayContact(params.prefill?.contact);
  const prefill = {
    name: params.prefill?.name || '',
    email: params.prefill?.email || '',
    ...(prefillContact ? { contact: prefillContact } : {}),
  };

  if (shouldUseNativeAndroidRazorpay()) {
    params.onBeforeOpen?.();
    RazorpayNative.open({
      key: params.key,
      amount: params.amount,
      currency: params.currency || 'INR',
      name: params.name || 'HostTech PG',
      description: params.description,
      order_id: params.order_id,
      prefill,
      config: HOSTTECH_RAZORPAY_DISPLAY_CONFIG,
      retry: { enabled: true, max_count: 4 },
      ...(params.notes ? { notes: params.notes } : {}),
      theme: { color: params.themeColor || '#326d75' },
    })
      .then((response) => params.onSuccess(response))
      .catch((err: any) => {
        const code = String(err?.code || err?.data?.code || 'PAYMENT_FAILED');
        const cancelled = Boolean(err?.data?.cancelled) || code === 'PAYMENT_CANCELLED';
        if (cancelled) {
          params.onDismiss();
          return;
        }
        params.onFailure({
          cancelled: false,
          code,
          description:
            err?.data?.description ||
            err?.message ||
            'Payment failed at Razorpay gateway.',
          payment_id: err?.data?.payment_id,
        });
      });
    return;
  }

  const sdkLoaded = await loadRazorpayCheckoutScript();
  if (!sdkLoaded || !window.Razorpay) {
    throw new Error(
      'Unable to load Razorpay Checkout. Please check your internet connection and try again.'
    );
  }

  const rzp = new window.Razorpay({
    key: params.key,
    amount: params.amount,
    currency: params.currency || 'INR',
    name: params.name || 'HostTech PG',
    description: params.description,
    order_id: params.order_id,
    prefill,
    config: HOSTTECH_RAZORPAY_DISPLAY_CONFIG,
    ...(params.notes ? { notes: params.notes } : {}),
    theme: { color: params.themeColor || '#326d75' },
    modal: {
      backdropclose: false,
      escape: true,
      ondismiss: params.onDismiss,
    },
    handler: params.onSuccess,
  });

  rzp.on('payment.failed', (failResp: any) => {
    params.onFailure({
      cancelled: false,
      code: failResp?.error?.code || 'PAYMENT_FAILED',
      description:
        failResp?.error?.description ||
        failResp?.error?.reason ||
        'Payment failed at Razorpay gateway.',
      payment_id: failResp?.error?.metadata?.payment_id,
    });
  });

  params.onBeforeOpen?.();
  rzp.open();
}
