import { Award, CreditCard, ShieldCheck, Users, Building2, Factory, Sparkles } from 'lucide-react';
import CardQrCode from '@/components/blue-card/CardQrCode';

const denominations = [
  { value: '20 lei', title: 'Marketplace', desc: '20 anunțuri distincte pe ciclu lunar' },
  { value: '100 lei', title: 'Blue Card', desc: 'Abonament lunar, orice tip de cont' },
  { value: '150 lei', title: 'Sindicat Virtual', desc: 'Blue Card + Marketplace + Sindicat' },
  { value: '80 lei', title: 'Card fizic', desc: 'Plată unică, la cerere' },
];

const pillars = [
  {
    icon: ShieldCheck,
    title: 'Evaluare pentru meseria declarată',
    text: 'Solicitantul răspunde la 10 întrebări de cunoștințe DA/NU și are nevoie de minimum 7 răspunsuri corecte pentru a continua verificarea.',
  },
  {
    icon: Users,
    title: 'Referințe contactate telefonic',
    text: 'Un operator uman contactează cel puțin două referințe. Fără diplomă de calificare sunt necesare patru referințe.',
  },
  {
    icon: Building2,
    title: 'Lucrări și documente analizate manual',
    text: 'Sunt solicitate dovezi pentru trei lucrări, cu adresă și două fotografii pentru fiecare, precum și diploma de calificare, dacă există.',
  },
  {
    icon: Factory,
    title: 'Aprobarea nu este automată',
    text: 'Operatorul verifică dosarul și decide manual înainte ca plata abonamentului să devină disponibilă. Promovarea testului nu garantează aprobarea.',
  },
];

export default function BlueCardInfo() {
  return (
    <section id="blue-card" className="scroll-mt-20 bg-white py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-700 border border-brand-200">
            <Sparkles className="h-3.5 w-3.5" />
            Produs Digital Românesc
          </span>
          <h2 className="mt-3 text-3xl font-bold leading-[1.2] text-slate-900 sm:text-4xl">
            Verificări documentate pentru profesioniștii din construcții
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Blue Card poate fi solicitat de orice tip de cont pentru profesionistul din construcții care îl reprezintă. Procesul combină o evaluare de
            cunoștințe cu verificarea manuală a documentelor, lucrărilor și referințelor. Verificarea descrisă nu
            include o probă practică pe șantier și nu reprezintă o garanție asupra lucrărilor viitoare.
          </p>

          <ul className="mt-8 space-y-5">
            {pillars.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 border border-brand-100">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-bold text-slate-900 text-sm sm:text-base">{title}</p>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-600">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <div className="group relative mx-auto aspect-[1.586] w-full max-w-md rounded-3xl bg-gradient-to-br from-slate-100 via-slate-400 to-slate-500 p-px shadow-2xl shadow-brand-900/40 transition-transform duration-500 hover:-rotate-1 hover:scale-[1.02]">
            <div className="relative h-full w-full overflow-hidden rounded-[23px] bg-gradient-to-br from-brand-500 via-brand-700 to-brand-900 p-8 text-white">
              <div
                className="pointer-events-none absolute inset-0 opacity-40"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(115deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 1px, transparent 1px, transparent 5px)',
                }}
              />
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-300/30 blur-3xl" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-brand-950/60 to-transparent" />
              <div className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-[300%]" />

              <div className="relative flex items-start justify-between">
                <span className="flex items-center gap-2 text-lg font-bold">
                  <Award className="h-6 w-6 text-slate-100" />
                  <span>Blue</span>
                  <span className="bg-gradient-to-r from-slate-100 via-slate-300 to-slate-100 bg-clip-text text-transparent">
                    Card
                  </span>
                </span>
                <CreditCard className="h-7 w-7 text-sky-100/80" />
              </div>
              <p className="absolute bottom-8 left-8 text-xs sm:text-sm uppercase tracking-[0.25em] text-sky-100/90 font-semibold">
                Evaluare • Verificare umană
              </p>
              <div className="absolute bottom-7 right-7">
                <CardQrCode value={typeof window !== 'undefined' ? window.location.origin : 'https://www.bluecard.ro'} size={80} />
              </div>
            </div>
          </div>

          <div className="mx-auto mt-8 grid max-w-md grid-cols-2 gap-2.5 sm:grid-cols-4">
            {denominations.map((item) => (
              <div key={item.value} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-center shadow-xs">
                <p className="text-base sm:text-lg font-bold text-slate-900">{item.value}</p>
                <p className="mt-0.5 text-xs font-semibold text-brand-700">{item.title}</p>
                <p className="mt-1 text-[11px] leading-tight text-slate-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
