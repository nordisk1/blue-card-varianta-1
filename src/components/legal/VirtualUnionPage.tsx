import { ArrowLeft, HeartHandshake, ShieldCheck, Scale, WalletCards } from 'lucide-react';
import BrandLogo from '@/components/layout/BrandLogo';

const benefits = [
  {
    icon: ShieldCheck,
    title: 'Calitate de membru',
    description: 'Planul de 150 lei/lună include Blue Card, până la 20 de anunțuri Marketplace pe ciclu de facturare și calitatea de membru al Sindicatului Virtual.',
  },
  {
    icon: WalletCards,
    title: 'Drepturi de reprezentare',
    description: 'La cerere, membrul poate solicita drepturi de reprezentare locală și acces suplimentar la resurse și administrare.',
  },
  {
    icon: Scale,
    title: 'Sprijin și informare',
    description: 'Acces la informații și sprijin privind drepturile profesionale, contractele și relațiile de muncă.',
  },
  {
    icon: HeartHandshake,
    title: 'Dashboard și comunitate',
    description: 'Beneficiul Blue Card rămâne activ, iar profilul poate accesa resurse și instrumente de gestionare determinat de administrator.',
  },
];

export default function VirtualUnionPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5 sm:px-8">
          <BrandLogo className="text-slate-900" />
          <a href="/#conturi" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-900">
            <ArrowLeft className="h-4 w-4" />
            Vezi planurile
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-700">Plan combinat de 150 lei/lună</p>
          <h1 className="mt-2 text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
            Sindicatul Virtual al Constructorilor
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
            Planul recurent de 150 lei include Blue Card (disponibil oricărui tip de cont după verificare), accesul
            Marketplace de 20 lei pentru până la 20 de anunțuri distincte în fiecare perioadă de facturare Stripe și
            calitatea de membru în Sindicatul Virtual, cu acces la reprezentare locală și dashboard.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {benefits.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <Icon className="h-6 w-6 text-brand-700" />
                <h2 className="mt-3 font-bold text-slate-900">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
              </article>
            ))}
          </div>

          <p className="mt-6 text-xs leading-relaxed text-slate-500">
            Serviciile de consiliere, reprezentare și accesul la dashboard sunt supuse termenilor și condițiilor
            aplicabile, care trebuie publicate înainte de activarea plăților.
          </p>
          <a
            href="/solicita?plan=unionist"
            className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-brand-700 px-6 py-3.5 text-sm font-semibold text-white hover:bg-brand-800 sm:w-auto"
          >
            Solicită planul de 150 lei
          </a>
        </div>
      </main>
    </div>
  );
}
