// Affiliate referral capture (?ref=COD). First-touch wins: once a code is
// stored, subsequent ?ref values do not overwrite it, matching the
// first-touch behaviour of the record_referral_attribution RPC.

const REFERRAL_KEY = 'bluecard.referral_code.v1';

export function captureReferralCode(): void {
  if (typeof window === 'undefined') return;
  try {
    const code = new URLSearchParams(window.location.search).get('ref');
    if (!code) return;
    const value = code.trim().toUpperCase();
    if (!value) return;
    if (!localStorage.getItem(REFERRAL_KEY)) {
      localStorage.setItem(REFERRAL_KEY, value);
    }
  } catch {
    // localStorage unavailable; ignore silently.
  }
}

export function getReferralCode(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(REFERRAL_KEY) ?? null;
  } catch {
    return null;
  }
}

export function clearReferralCode(): void {
  try {
    localStorage.removeItem(REFERRAL_KEY);
  } catch {
    // ignore
  }
}

/** Builds the checkout body, injecting referral_code only when one is stored. */
export function withReferralCode<T extends Record<string, unknown>>(body: T): T {
  const code = getReferralCode();
  return code ? { ...body, referral_code: code } : body;
}
