const ONBOARDING_COMPLETED_KEY = 'hosttech_has_seen_onboarding';

/**
 * Checks whether the user has already completed or skipped onboarding.
 * Safe in SSR/non-browser environments where window or localStorage is absent.
 */
export function hasSeenOnboarding(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ONBOARDING_COMPLETED_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Persists onboarding completion when the user finishes slide 5 or clicks Skip.
 */
export function markOnboardingCompleted(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ONBOARDING_COMPLETED_KEY, 'true');
  } catch {
    // Ignore storage quota or private-mode write errors
  }
}

/**
 * Optional helper for testing or resetting onboarding state explicitly.
 */
export function resetOnboardingStatus(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ONBOARDING_COMPLETED_KEY);
  } catch {
    // Ignore storage errors
  }
}
