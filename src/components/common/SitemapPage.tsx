import { ArrowLeft, BookOpenCheck, CreditCard, Gift, LayoutGrid, Map, Newspaper, Store, Users, Wrench } from 'lucide-react';
import BrandLogo from '@/components/layout/BrandLogo';

interface SitemapEntry {
  title: string;
  href: string;
  description: string;
  icon: typeof LayoutGrid;
}

const entries: SitemapEntry[] = [
  {
    title: 'Acasă',
    href: '/',
    description: 'Landing page și prezentarea Blue Card.',
    icon: LayoutGrid,
  },
  {
    title: 'Despre noi',
    href: '/despre-noi',
    description: 'Povestea Blue Card, valorile comunității și formularul de contact.',
    icon: Users,
  },
  {
    title: 'Chestionare pentru meseriași',
    href: '/chestionare',
    description: 'Teste gratuite de siguranță, conduită pe șantier și cunoștințe pentru mai multe meserii.',
    icon: BookOpenCheck,
  },
  {
    title: 'Cardinals – Calificare Profesională',
    href: '/cardinals',
    description: 'Cursuri acreditate și diplome recunoscute pentru meserii în construcții și instalații.',
    icon: BookOpenCheck,
  },
  {
    title: 'Comunitatea meseriașilor',
    href: '/feed',
    description: 'Postări, lucrări și anunțuri din comunitatea profesioniștilor în construcții.',
    icon: Wrench,
  },
  {
    title: 'Întrebări și răspunsuri',
    href: '/comunitate/intrebari',
    description: 'Adresează o întrebare comunității sau oferă o soluție tehnică altor membri.',
    icon: Wrench,
  },
  {
    title: 'Revista Construcțiilor',
    href: '/revista',
    description: 'Știri, reportaje de șantier în direct, tehnologii și advertoriale din industrie.',
    icon: Newspaper,
  },
  {
    title: 'Blue Card',
    href: '/blue-card',
    description: 'Află cum funcționează evaluarea, verificările manuale și solicitarea Blue Card.',
    icon: CreditCard,
  },
  {
    title: 'Verificare meseriaș',
    href: '/verificare-meserias',
    description: 'Criteriile și pașii verificării unui profil de meseriaș sau specialist.',
    icon: Wrench,
  },
  {
    title: 'Verificare firmă de construcții',
    href: '/verificare-firme-constructii',
    description: 'Prezentarea și verificarea profilului unei firme sau al unui furnizor.',
    icon: Users,
  },
  {
    title: 'Cum funcționează verificarea',
    href: '/cum-functioneaza-verificarea',
    description: 'Etapele, limitele și criteriile procesului Blue Card.',
    icon: BookOpenCheck,
  },
  {
    title: 'Suport și întrebări frecvente',
    href: '/suport',
    description: 'Ajutor pentru cont, verificare, abonamente, profil și date personale.',
    icon: LayoutGrid,
  },
  {
    title: 'Solicită abonament',
    href: '/solicita',
    description: 'Vezi opțiunile de abonament pentru membrii și firmele din comunitate.',
    icon: CreditCard,
  },
  {
    title: 'Marketplace',
    href: '/marketplace',
    description: 'Explorează anunțurile publice ale membrilor și firmelor din construcții.',
    icon: Store,
  },
  {
    title: 'Program de Afiliere',
    href: '/afiliere',
    description: 'Recomandă meseriași și firme, câștigă puncte și folosește-le în Marketplace-ul cu puncte.',
    icon: Gift,
  },
  {
    title: 'Profile demonstrative',
    href: '/exemple-profile',
    description: 'Vezi exemple fictive de profiluri, portofolii și anunțuri. Nu sunt conturi reale.',
    icon: Users,
  },
  {
    title: 'Feed',
    href: '/feed',
    description: 'Feed-ul comunității, postările și interacțiunile.',
    icon: Map,
  },
  {
    title: 'Termeni și condiții',
    href: '/termeni-si-conditii',
    description: 'Documente legale și politicile platformei.',
    icon: LayoutGrid,
  },
  {
    title: 'Sindicatul Virtual',
    href: '/sindicat',
    description: 'Beneficiile planului de membru al Sindicatului Virtual.',
    icon: Users,
  },
];

export default function SitemapPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
          <BrandLogo className="text-slate-900" />
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Înapoi la site
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-12">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-700">Navigare site</p>
          <h1 className="mt-2 text-2xl font-bold leading-[1.2] text-slate-900 sm:text-4xl">Sitemap Blue Card</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
            Structura principală a platformei și toate paginile publice accesibile din aplicație.
          </p>

          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {entries.map(({ title, href, description, icon: Icon }) => (
              <a
                key={`${href}-${title}`}
                href={href}
                className="group rounded-2xl border border-slate-200 bg-slate-50 p-5 transition-all hover:border-brand-200 hover:bg-white hover:shadow-md"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">{title}</p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
                    <span className="mt-3 inline-block text-sm font-semibold text-brand-700">{href}</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
