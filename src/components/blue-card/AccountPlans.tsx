import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { accountPlans, type AccountType } from '@/data/accountPlans';
import { getPlanPath, getSignupPath } from '@/lib/account-routes';
import { useAuth } from '@/lib/use-auth';

function actionLabel(planId: AccountType) {
  if (planId === 'simple') return 'Creează cont gratuit';
  if (planId === 'member') return 'Solicită Blue Card';
  if (planId === 'unionist') return 'Solicită planul de 150 lei';
  return 'Solicită cont firmă';
}

export default function AccountPlans() {
  const { user } = useAuth();

  return (
    <section id="conturi" className="scroll-mt-20 bg-slate-50 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-brand-700">
            <ShieldCheck className="h-4 w-4" />
            Alege tipul de cont potrivit
          </p>
          <h2 className="mt-3 text-3xl font-bold leading-[1.2] text-slate-900 sm:text-4xl">
            Patru opțiuni clare pentru comunitatea Blue Card
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Poți solicita Blue Card fără să ai un cont. Celelalte planuri urmează fluxurile lor de înregistrare și plată.
          </p>
          <a
            href="/exemple-profile"
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-900"
          >
            Vezi profile și anunțuri demonstrative
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        <div className="mt-10 grid gap-4 sm:mt-12 sm:gap-6 md:grid-cols-2 xl:mt-14 xl:grid-cols-4">
          {accountPlans.map((plan) => (
            <article
              key={plan.id}
              className={`relative flex flex-col rounded-2xl border bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-7 ${
                plan.highlighted ? 'border-brand-700 ring-2 ring-brand-700/20 shadow-lg' : 'border-slate-200 shadow-sm'
              }`}
            >
              {plan.highlighted && (
                <span className="absolute -top-3 left-7 rounded-full bg-gold-500 px-3 py-1 text-xs font-semibold text-slate-900 shadow-sm">
                  Acces Marketplace
                </span>
              )}
              <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
              <p className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-slate-900">{plan.price}</span>
                {plan.period && <span className="text-sm font-medium text-slate-500">{plan.period}</span>}
              </p>
              <p className="mt-3 min-h-[72px] text-sm leading-relaxed text-slate-600">{plan.description}</p>

              <ul className="mt-6 flex-1 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-2.5 text-xs leading-normal text-slate-700">
                    <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-700" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              {plan.id === 'unionist' && (
                <a
                  href="/sindicat"
                  className="mt-6 text-center text-sm font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-900"
                >
                  Află ce beneficii include
                </a>
              )}
              <a
                href={
                  plan.id === 'member'
                    ? '/blue-card'
                    : plan.id === 'simple'
                    ? getSignupPath(plan.id)
                    : user
                      ? getPlanPath(plan.id)
                      : getSignupPath(plan.id, getPlanPath(plan.id))
                }
                className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors ${
                  plan.highlighted
                    ? 'bg-brand-700 text-white hover:bg-brand-800'
                    : 'border border-slate-300 text-slate-800 hover:border-brand-700 hover:text-brand-700'
                }`}
              >
                {actionLabel(plan.id)}
                <ArrowRight className="h-4 w-4" />
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
