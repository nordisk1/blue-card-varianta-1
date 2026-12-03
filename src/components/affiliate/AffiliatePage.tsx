import { Award, Gift, Loader2, LogIn, Share2, Sparkles, TrendingUp, UserPlus, Users } from 'lucide-react';

import AffiliatePanel from '@/components/affiliate/AffiliatePanel';
import { useAuth } from '@/lib/use-auth';

const REWARD_RATES = [
  { plan: 'Blue Card (abonament client)', points: 100 },
  { plan: 'Sindicat Virtual', points: 150 },
  { plan: 'Cont firmă', points: 10 },
  { plan: 'Marketplace firmă', points: 25 },
  { plan: 'Acces Marketplace', points: 20 },
];

export default function AffiliatePage() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <main className="pt-20">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-slate-900 px-5 py-16 text-white sm:px-8 sm:py-20">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-gold-400/15 via-transparent to-transparent pointer-events-none" />
          <div className="relative mx-auto max-w-5xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-gold-300">
              <Sparkles className="h-3.5 w-3.5" />
              Program de Afiliere Blue Card
            </div>
            <h1 className="mt-5 max-w-3xl text-3xl font-black leading-tight sm:text-4xl lg:text-5xl">
              Recomandă meseriași și firme, câștigă puncte, folosește-le în recompense
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
              Orice utilizator cu cont primește un cod de afiliat unic. Când o recomandare finalizează un abonament
              plătit, primești automat puncte. Punctele se cheltuie pe produse și servicii din Marketplace-ul cu puncte.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
            </div>
          ) : user ? (
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-brand-700">
                <Award className="h-5 w-5" />
                Contul tău de afiliat
              </div>
              <AffiliatePanel />
            </div>
          ) : (
            <VisitorView />
          )}
        </section>
      </main>
    </div>
  );
}

function VisitorView() {
  return (
    <div className="space-y-8">
      {/* How it works */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Share2, title: '1. Distribuie linkul', text: 'Primești un cod unic pe care îl incluzi în linkul de recomandare către clienți și colaboratori.' },
          { icon: TrendingUp, title: '2. Recomandarea plătește', text: 'Când o persoană recomandată finalizează un abonament Blue Card / Sindicat / firmă, punctele se adaugă automat.' },
          { icon: Gift, title: '3. Revendică recompense', text: 'Folosește punctele acumulate pentru produse și servicii din Marketplace-ul cu puncte.' },
        ].map((step) => (
          <div key={step.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <step.icon className="h-7 w-7 text-brand-700" />
            <p className="mt-3 font-bold text-slate-900">{step.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.text}</p>
          </div>
        ))}
      </div>

      {/* Reward rates */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <TrendingUp className="h-5 w-5 text-brand-700" />
          <h2 className="text-sm font-bold text-slate-900">Puncte acordate per abonament plătit de o recomandare</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {REWARD_RATES.map((rate) => (
            <div key={rate.plan} className="flex items-center justify-between px-5 py-3 text-sm">
              <span className="text-slate-700">{rate.plan}</span>
              <span className="font-bold tabular-nums text-brand-700">+{rate.points} puncte</span>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="rounded-3xl border border-brand-200 bg-brand-50/60 p-8 text-center">
        <Users className="mx-auto h-10 w-10 text-brand-700" />
        <h2 className="mt-3 text-xl font-bold text-slate-900">Alătură-te programului de afiliere</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
          Creează un cont gratuit sau conectează-te pentru a primi codul tău de afiliat, a vedea soldul de puncte și a
          revendica recompense. Nu ai nevoie de abonament plătit pentru a deveni afiliat.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <a
            href="/cont?mode=signup&redirect=/afiliere"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-800"
          >
            <UserPlus className="h-4 w-4" />
            Creează cont gratuit
          </a>
          <a
            href="/cont?mode=signin&redirect=/afiliere"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:border-brand-700 hover:text-brand-700"
          >
            <LogIn className="h-4 w-4" />
            Intră în cont
          </a>
        </div>
      </div>
    </div>
  );
}
