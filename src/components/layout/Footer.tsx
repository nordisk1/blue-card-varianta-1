import { ArrowRight, Award, Mail, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '@/components/layout/BrandLogo';
import { useAuth } from '@/lib/use-auth';

const sheenTexture = {
  backgroundImage:
    'repeating-linear-gradient(115deg, rgba(129,140,248,0.12) 0px, rgba(129,140,248,0.12) 1px, transparent 1px, transparent 5px)',
};

export default function Footer() {
  const { user, profile } = useAuth();
  const isOwner =
    Boolean(profile) &&
    user?.email?.toLowerCase() === 'nordiskgrup@gmail.com';
  return (
    <footer className="bg-white">
      <div className="mx-auto max-w-6xl px-5 pb-8 pt-14 sm:px-8 sm:pb-10 sm:pt-24">
        <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-100 via-indigo-300 to-slate-400 p-px shadow-2xl shadow-indigo-500/20">
          <div className="relative h-full w-full overflow-hidden rounded-[23px] bg-gradient-to-br from-brand-300 via-brand-500 to-brand-700 px-5 py-8 text-white sm:px-14 sm:py-14">
            <div className="pointer-events-none absolute inset-0 opacity-60" style={sheenTexture} />
            <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-indigo-300/40 blur-3xl" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-indigo-900/30 to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-indigo-200/40 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-[300%]" />

            <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-brand-900">
                  <Award className="h-4 w-4" />
                  Produs Digital • Elita din Construcții
                </p>
                <h2 className="mt-3 text-2xl font-bold leading-[1.2] text-slate-900 sm:text-4xl">
                  Încredere garantată: Muncitori selectați riguros, firme analizate și materiale la preț de fabrică
                </h2>
                <p className="mt-2 text-sm text-brand-950 font-medium">
                  Nu oricine obține Blue Card. Alătură-te elitei meșterilor și companiilor din România.
                </p>
              </div>
              <Link
                to="/solicita"
                className="group/cta inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-indigo-950 sm:w-auto sm:px-7 sm:text-base"
              >
                Vezi planurile
                <ArrowRight className="h-5 w-5 transition-transform group-hover/cta:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-8 sm:flex-row">
          <BrandLogo className="text-slate-900" />
          <div className="flex flex-col items-center gap-2 text-sm text-slate-500 sm:items-end">
            <a href="mailto:nordiskgrup@gmail.com" className="inline-flex items-center gap-2 font-medium text-slate-700 transition-colors hover:text-brand-700">
              <Mail className="h-4 w-4" />
              nordiskgrup@gmail.com
            </a>

            <div className="flex flex-wrap justify-center sm:justify-end gap-x-6 gap-y-2 mt-2">
              <Link to="/despre-noi" className="font-medium text-slate-700 transition-colors hover:text-brand-700">
                Despre noi
              </Link>
              <Link to="/afiliere" className="flex items-center gap-1 font-medium text-slate-700 transition-colors hover:text-brand-700">
                <Users className="h-4 w-4" />
                Program Afiliere
              </Link>
              <Link to="/revista" className="font-medium text-slate-700 transition-colors hover:text-brand-700">
                Revistă
              </Link>
              <Link to="/termeni-si-conditii" className="font-medium text-slate-700 transition-colors hover:text-brand-700">
                Termeni și condiții
              </Link>
              <Link to="/confidentialitate" className="font-medium text-slate-700 transition-colors hover:text-brand-700">
                Informare date personale
              </Link>
              <Link to="/marketplace" className="font-medium text-slate-700 transition-colors hover:text-brand-700">
                Marketplace
              </Link>
            </div>

            <div className="flex items-center gap-4 mt-2">
              <Link to="/sitemap" className="font-medium text-slate-700 transition-colors hover:text-brand-700">
                Sitemap
              </Link>
              {isOwner && (
                <Link
                  to="/admin-secret-dashboard"
                  className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-brand-700 hover:text-brand-700"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}
            </div>

           <p className="mt-4">© {new Date().getFullYear()} Blue Card<sup className="text-[10px] ml-0.5 align-super font-semibold text-gray-400">™</sup> — Toate drepturile rezervate.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}