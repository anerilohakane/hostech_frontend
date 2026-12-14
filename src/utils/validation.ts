export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const UPI_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
export const ACCOUNT_NUMBER_REGEX = /^[0-9]{9,18}$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
export const AADHAAR_REGEX = /^[0-9]{12}$/;

export function normalizeDigits(val: unknown, maxLen?: number): string {
  const digits = String(val ?? '').replace(/\D/g, '');
  return maxLen ? digits.slice(0, maxLen) : digits;
}

export function normalizeIndianMobile(val: unknown): string {
  const digits = normalizeDigits(val);
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(0, 10);
}

export function isValidEmail(val: unknown): boolean {
  return EMAIL_REGEX.test(String(val ?? '').trim());
}

export function isValidPhone10(val: unknown): boolean {
  return /^[0-9]{10}$/.test(normalizeIndianMobile(val));
}

export function isValidPincode(val: unknown): boolean {
  return PINCODE_REGEX.test(String(val ?? '').trim());
}

export function isValidIfsc(val: unknown): boolean {
  return IFSC_REGEX.test(String(val ?? '').replace(/\s+/g, '').toUpperCase());
}

export function isValidUpi(val: unknown): boolean {
  return UPI_REGEX.test(String(val ?? '').trim().toLowerCase());
}

export function isValidBankAccount(val: unknown): boolean {
  return ACCOUNT_NUMBER_REGEX.test(String(val ?? '').replace(/[\s-]+/g, '').trim());
}
