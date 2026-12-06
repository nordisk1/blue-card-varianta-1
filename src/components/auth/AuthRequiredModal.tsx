import { useEffect, useState } from 'react';
import { LockKeyhole, UserPlus, X } from 'lucide-react';
import {
  AUTH_REQUIRED_EVENT,
  type AuthRequiredDetail,
} from '@/lib/auth-required';

export default function AuthRequiredModal({
  initialRequest = null,
}: {
  initialRequest?: AuthRequiredDetail | null;
}) {
  const [request, setRequest] = useState<AuthRequiredDetail | null>(initialRequest);

  useEffect(() => {
    const handleRequest = (event: Event) => {
      setRequest((event as CustomEvent<AuthRequiredDetail>).detail);
    };
    window.addEventListener(AUTH_REQUIRED_EVENT, handleRequest);
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, handleRequest);
  }, []);

  if (!request) return null;

  const redirect = encodeURIComponent(request.redirect);
  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setRequest(null);
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-required-title"
        className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={() => setRequest(null)}
          className="ml-auto block rounded-full p-2 text-slate-500 hover:bg-slate-100"
          aria-label="Închide"
        >
          <X className="h-5 w-5" />
        </button>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <LockKeyhole className="h-7 w-7" />
        </span>
        <h2
          id="auth-required-title"
          className="mt-5 text-center text-xl font-bold text-slate-900"
        >
          Creează un cont gratuit
        </h2>
        <p className="mt-3 text-center text-sm leading-relaxed text-slate-600">
          Pentru a {request.action}, ai nevoie de un cont Blue Card. Poți continua
          să vizitezi gratuit toate informațiile publice.
        </p>
        <a
          href={`/cont?mode=signup&type=individual&redirect=${redirect}`}
          onClick={() => setRequest(null)}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-800"
        >
          <UserPlus className="h-4 w-4" />
          Fă-ți cont
        </a>
        <a
          href={`/cont?mode=signin&redirect=${redirect}`}
          onClick={() => setRequest(null)}
          className="mt-3 block text-center text-sm font-semibold text-brand-700 hover:underline"
        >
          Am deja cont
        </a>
      </section>
    </div>
  );
}
