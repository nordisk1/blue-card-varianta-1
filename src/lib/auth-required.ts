export const AUTH_REQUIRED_EVENT = 'bluecard:auth-required';

export interface AuthRequiredDetail {
  action: string;
  redirect: string;
}

export function requestAccount(action: string, redirect?: string) {
  window.dispatchEvent(
    new CustomEvent(AUTH_REQUIRED_EVENT, {
      detail: {
        action,
        redirect: redirect ?? window.location.pathname + window.location.search,
      },
    }),
  );
}
