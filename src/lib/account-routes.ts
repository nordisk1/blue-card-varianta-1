import type { AccountType } from '@/data/accountPlans';

export function getPlanPath(plan: AccountType) {
  if (plan === 'member') return '/blue-card';
  return `/solicita?plan=${encodeURIComponent(plan)}`;
}

export function getSignupPath(plan: AccountType, redirect?: string) {
  if (plan === 'member') return '/blue-card';
  const type = plan === 'company' ? 'construction_company' : 'individual';
  const search = new URLSearchParams({ mode: 'signup', type });
  if (redirect) search.set('redirect', redirect);
  return `/cont?${search.toString()}`;
}
