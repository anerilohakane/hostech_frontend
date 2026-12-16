export type TrackerTab =
  | 'overview'
  | 'staff'
  | 'providers'
  | 'bills'
  | 'other'
  | 'payments'
  | 'reports'
  | 'settings';

export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer' | 'Card' | 'Other';

export interface PendingUpiPrompt {
  paymentId: string;
  amount: number;
  payeeName: string;
  payeeUpiId: string;
  upiUri: string;
  transactionRef: string;
  title: string;
}

export const MONEY = (n?: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export function launchUpiIntentUrl(upiUri: string) {
  if (!upiUri) return;
  try {
    const a = document.createElement('a');
    a.href = upiUri;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {
    window.location.href = upiUri;
  }
}

export function extractErrorMessage(err: any, fallback = 'Action failed.') {
  return err?.response?.data?.error || err?.message || fallback;
}
