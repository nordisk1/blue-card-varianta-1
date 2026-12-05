import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { seoLandingPagesBySlug } from '@/data/seo/landingPages';
import { useTranslation } from 'react-i18next';
import { supportedLanguages } from '@/i18n';

type SeoEntry = {
  title: string;
  description: string;
  keywords: string[];
  type?: 'website' | 'article';
  noindex?: boolean;
  schemaType?: 'WebPage' | 'CollectionPage' | 'AboutPage' | 'ContactPage';
};

const SITE_URL = 'https://www.bluecard.ro';
const DEFAULT_IMAGE =
  'https://images.pexels.com/photos/39970082/pexels-photo-39970082.jpeg?auto=compress&cs=tinysrgb&w=1200&h=630&fit=crop';

const routes: Record<string, SeoEntry> = {
  '/': {
    title: 'Blue Card România – Profesioniști verificați în construcții',
    description:
      'Platformă pentru profesioniști în construcții, cu aprecieri, comentarii și recenzii ale comunității și verificare de către operatori umani, unde este cazul.',
    keywords: [
      'profesioniști în construcții',
      'meseriași verificați',
      'firme construcții',
      'Blue Card România',
      'încredere în construcții',
      'materiale de construcții',
    ],
  },
  '/blue-card': {
    title: 'Blue Card – Verificare pentru profesioniști în construcții',
    description:
      'Află cum funcționează evaluarea meseriașilor: chestionar tehnic, analiză de portofoliu, diplomă, lucrări executate, referințe telefonice și aprobare manuală.',
    keywords: [
      'verificare meseriași',
      'Blue Card profesioniști',
      'profil verificat construcții',
      'referințe meseriași',
      'evaluare profesională',
    ],
  },
  '/membri': {
    title: 'Membri și meseriași din construcții | Blue Card',
    description:
      'Explorează profile de meseriași, specialiști și firme de construcții. Compară experiența, meseria, localitatea, lucrările publicate și calificările disponibile.',
    keywords: [
      'căutare meseriași',
      'membri Blue Card',
      'instalatori verificați',
      'electricieni construcții',
      'firme de construcții',
    ],
    schemaType: 'CollectionPage',
  },
  '/feed': {
    title: 'Feedul profesioniștilor din construcții | Blue Card',
    description:
      'Urmărește lucrări, proiecte, locuri de muncă, cursuri, anunțuri și idei din comunitatea construcțiilor. Descoperă echipe, furnizori și specialiști activi.',
    keywords: [
      'comunitate construcții',
      'șantier și meseriași',
      'locuri de muncă construcții',
      'lucrări de construcții',
      'furnizori materiale',
    ],
    schemaType: 'CollectionPage',
  },
  '/comunitate/intrebari': {
    title: 'Întrebări și răspunsuri din construcții | Blue Card',
    description:
      'Pune întrebări despre execuție, materiale, norme, contracte, siguranță și alegeri tehnice. Primește soluții argumentate de la meseriași și profesioniști.',
    keywords: [
      'întrebări construcții',
      'sfaturi meseriași',
      'răspunsuri tehnice construcții',
      'expert construcții',
      'probleme șantier',
    ],
    schemaType: 'CollectionPage',
  },
  '/marketplace': {
    title: 'Marketplace construcții: materiale, utilaje și servicii',
    description:
      'Descoperă materiale, scule, utilaje, echipamente și servicii publicate de firme și profesioniști din construcții. Analizează vânzătorul, zona și detaliile anunțului.',
    keywords: [
      'marketplace construcții',
      'materiale de construcții online',
      'utilaje construcții',
      'scule profesionale',
      'anunțuri firme construcții',
    ],
    schemaType: 'CollectionPage',
  },
  '/revista': {
    title: 'Revista construcțiilor – Știri, tehnologie și legislație',
    description:
      'Citește articole despre proiecte, tehnologii, nZEB, autorizații, legislație, materiale, siguranța muncii și practici profesionale din industria construcțiilor.',
    keywords: [
      'revista construcțiilor',
      'știri construcții',
      'legislație construcții',
      'materiale inovatoare',
      'siguranță în construcții',
    ],
    schemaType: 'CollectionPage',
  },
  '/chestionare': {
    title: 'Chestionare pentru meseriași și siguranță în construcții',
    description:
      'Testează-ți cunoștințele despre instalare, finisaje, zidărie, electricitate, protecția muncii, echipamente și conduita profesională pe șantier.',
    keywords: [
      'chestionare construcții',
      'test electrician',
      'test instalator',
      'SSM construcții',
      'test meseriași',
      'siguranță pe șantier',
    ],
    schemaType: 'CollectionPage',
  },
  '/cardinals': {
    title: 'Cursuri și calificări profesionale în construcții | Cardinals',
    description:
      'Informează-te despre calificări pentru electrician, instalator sanitar, instalații termice, panouri fotovoltaice și meserii de construcții cu diplome recunoscute.',
    keywords: [
      'cursuri construcții',
      'calificare profesională',
      'curs electrician',
      'curs instalator',
      'panouri fotovoltaice curs',
      'diplomă meserie',
    ],
  },
  '/nordisk': {
    title: 'Servicii și lucrări de construcții | Nordisk',
    description:
      'Descoperă servicii de construcții, renovare și finisaje, cu prezentarea lucrărilor, disciplinarea execuției, calitatea materialelor și responsabilitatea echipei.',
    keywords: [
      'firmă construcții',
      'construcții rezidențiale',
      'renovări',
      'finisaje profesionale',
      'echipă șantier',
      'calitate construcții',
    ],
  },
  '/sindicat': {
    title: 'Sindicat Virtual pentru profesioniști în construcții',
    description:
      'Un cadru comunitar pentru respectarea codului de onoare, etică, drept la replică, raportarea comportamentelor neprofesionale și protejarea reputației meseriașilor.',
    keywords: [
      'sindicat construcții',
      'cod de onoare meseriași',
      'etică profesională',
      'drepturi muncitori construcții',
      'litigii șantier',
    ],
  },
  '/cod-de-onoare': {
    title: 'Codul de Onoare al profesioniștilor în construcții',
    description:
      'Principii pentru muncă corectă, promisiuni realiste, materiale conforme, securitate, respect față de client și colaboratori și asumarea responsabilității pe șantier.',
    keywords: [
      'cod de onoare construcții',
      'profesionalism meseriași',
      'etică pe șantier',
      'materiale conforme',
      'responsabilitate profesională',
    ],
  },
  '/despre-noi': {
    title: 'Despre Blue Card – Respect și încredere în construcții',
    description:
      'Povestea comunității Blue Card: promovăm meseria bine făcută, transparența profilurilor, verificarea informațiilor și relații mai sigure între clienți și profesioniști.',
    keywords: [
      'despre Blue Card',
      'încredere în meseriași',
      'profesionalism construcții',
      'comunitate meseriași',
      'lucrări bine făcute',
    ],
    schemaType: 'AboutPage',
  },
  '/afiliere': {
    title: 'Program de afiliere pentru comunitatea Blue Card',
    description:
      'Recomandă platforma unor meseriași și firme, urmărește punctele câștigate și utilizează-le pentru recompense în Marketplace-ul Blue Card.',
    keywords: [
      'afiliere construcții',
      'recomandă meseriași',
      'puncte Blue Card',
      'recompense profesioniști',
      'program recomandare',
    ],
  },
  '/solicita': {
    title: 'Abonamente pentru profesioniști și firme de construcții',
    description:
      'Compară opțiunile pentru profil, Marketplace, Blue Card și Sindicat Virtual. Alege accesul potrivit pentru promovarea serviciilor și verificarea competențelor.',
    keywords: [
      'abonament Blue Card',
      'acces Marketplace construcții',
      'plan firmă construcții',
      'promovare meseriași',
      'verificare Blue Card',
    ],
  },
  '/comanda-card': {
    title: 'Comandă card fizic Blue Card pentru profesioniști',
    description:
      'Solicită cardul fizic Blue Card asociat profilului tău verificat, după confirmarea identității și completarea datelor necesare pentru livrare.',
    keywords: [
      'card fizic Blue Card',
      'card meseriaș verificat',
      'identificare profesională',
      'profil profesionist construcții',
    ],
    noindex: true,
  },
  '/termeni-si-conditii': {
    title: 'Termeni, confidențialitate și reguli de utilizare | Blue Card',
    description:
      'Citește condițiile platformei Blue Card privind conturile, verificarea, plățile, publicarea de conținut, protecția datelor, raportarea și responsabilitatea utilizatorilor.',
    keywords: [
      'termeni Blue Card',
      'confidențialitate',
      'reguli platformă construcții',
      'protecția datelor',
    ],
  },
  '/exemple-profile': {
    title: 'Exemple de profile profesionale în construcții',
    description:
      'Explorează profile demonstrative pentru specialiști, meseriași și firme din construcții, inclusiv portofolii, servicii, lucrări și prezentări de anunțuri.',
    keywords: [
      'profil meseriaș exemplu',
      'portofoliu construcții',
      'prezentare firmă construcții',
      'profil profesionist',
    ],
    noindex: true,
  },
  '/sitemap': {
    title: 'Hartă site Blue Card România',
    description:
      'Navighează toate paginile publice Blue Card: profesioniști, comunitate, verificare, materiale, Marketplace, Revista construcțiilor și informații profesionale.',
    keywords: ['sitemap Blue Card', 'pagini comunitate construcții', 'structură site'],
  },
};

const privatePrefixes = ['/cont', '/create-profile', '/admin-secret-dashboard'];

function getSeoEntry(pathname: string): SeoEntry {
  const landingPage = seoLandingPagesBySlug.get(pathname.slice(1));
  if (landingPage) {
    return {
      title: landingPage.title,
      description: landingPage.description,
      keywords: landingPage.keywords,
      schemaType: 'WebPage',
    };
  }
  if (privatePrefixes.some((prefix) => pathname.startsWith(prefix))) {
    return {
      title: 'Cont și administrare | Blue Card',
      description: 'Zona securizată a platformei Blue Card.',
      keywords: ['cont Blue Card', 'administrare Blue Card'],
      noindex: true,
    };
  }

  if (pathname.startsWith('/comunitate/intrebari/')) {
    return {
      title: 'Întrebare tehnică din construcții | Blue Card',
      description:
        'Răspunsuri și soluții pentru o întrebare despre meserii, materiale, execuție, legislație, proiectare sau organizarea lucrărilor de construcții.',
      keywords: [
        'întrebare construcții',
        'soluție tehnică',
        'sfat profesionist construcții',
      ],
    };
  }

  if (pathname.startsWith('/profil/') || pathname.startsWith('/bluecard/')) {
    return {
      title: 'Profil profesionist în construcții | Blue Card',
      description:
        'Profilul unui profesionist sau al unei firme din construcții: activitate, experiență, portofoliu, servicii, localitate și date profesionale publice.',
      keywords: [
        'profil meseriaș',
        'portofoliu profesionist',
        'firmă construcții',
      ],
    };
  }

  if (pathname.startsWith('/revista/')) {
    return {
      title: 'Articol despre construcții | Revista Blue Card',
      description:
        'Informații profesionale despre lucrări, materiale, legislație, tehnologie, siguranță și practici din industria construcțiilor.',
      keywords: ['articol construcții', 'revista construcțiilor', 'șantier'],
      type: 'article',
    };
  }

  if (pathname.startsWith('/feed/') && pathname !== '/feed/') {
    return {
      title: 'Postare din comunitatea construcțiilor | Blue Card',
      description:
        'Lucrări, experiență, știri și oportunități publicate de profesioniștii comunității Blue Card.',
      keywords: ['postare construcții', 'lucrare meseriaș', 'comunitate Blue Card'],
      type: 'article',
    };
  }

  if (pathname.startsWith('/marketplace/') && pathname !== '/marketplace/') {
    return {
      title: 'Anunț materiale și servicii de construcții | Blue Card',
      description:
        'Anunț public din Marketplace Blue Card: materiale, utilaje, echipamente și servicii pentru construcții.',
      keywords: ['anunț construcții', 'marketplace materiale', 'utilaje construcții'],
    };
  }

  if (pathname.startsWith('/exemple-profile/')) {
    return {
      ...routes['/exemple-profile'],
      title: 'Profil demonstrativ în construcții | Blue Card',
    };
  }

  return routes[pathname] ?? {
    title: 'Blue Card România – Comunitatea profesioniștilor în construcții',
    description:
      'Informații, servicii și oportunități pentru meseriași, firme, furnizori și beneficiari din industria construcțiilor din România.',
    keywords: ['Blue Card România', 'construcții', 'meseriași', 'firme'],
    noindex: true,
  };
}

export default function RouteSeo() {
  const { i18n } = useTranslation();
  const { pathname } = useLocation();
  const entry = getSeoEntry(pathname);
  const baseUrl = `${SITE_URL}${pathname === '/' ? '/' : pathname}`;
  const language = supportedLanguages.includes(i18n.resolvedLanguage as typeof supportedLanguages[number])
    ? i18n.resolvedLanguage as typeof supportedLanguages[number]
    : 'ro';
  const localizedUrl = (locale: typeof supportedLanguages[number]) =>
    locale === 'ro' ? baseUrl : `${baseUrl}?lang=${locale}`;
  const canonical = localizedUrl(language);
  const languageLocale: Record<typeof supportedLanguages[number], string> = {
    ro: 'ro-RO',
    en: 'en-US',
    fr: 'fr-FR',
    de: 'de-DE',
    es: 'es-ES',
  };
  const robots = entry.noindex
    ? 'noindex, nofollow, noarchive'
    : 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';
  const schema = {
    '@context': 'https://schema.org',
    '@type': entry.schemaType ?? 'WebPage',
    name: entry.title,
    description: entry.description,
    url: canonical,
    inLanguage: languageLocale[language],
    isPartOf: {
      '@type': 'WebSite',
      name: 'Blue Card România',
      url: SITE_URL,
    },
    about: [
      'construcții',
      'meseriași',
      'materiale de construcții',
      'profesionalism',
      'siguranța lucrărilor',
    ],
  };

  return (
    <Helmet>
      <title>{entry.title}</title>
      <meta name="description" content={entry.description} />
      <meta name="keywords" content={entry.keywords.join(', ')} />
      <meta name="robots" content={robots} />
      <meta name="googlebot" content={robots} />
      <link rel="canonical" href={canonical} />
      {!entry.noindex && supportedLanguages.map((locale) => (
        <link
          key={locale}
          rel="alternate"
          hrefLang={locale}
          href={localizedUrl(locale)}
        />
      ))}
      {!entry.noindex && <link rel="alternate" hrefLang="x-default" href={baseUrl} />}

      <meta property="og:type" content={entry.type ?? 'website'} />
      <meta property="og:locale" content={languageLocale[language]} />
      <meta property="og:site_name" content="Blue Card România" />
      <meta property="og:title" content={entry.title} />
      <meta property="og:description" content={entry.description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={DEFAULT_IMAGE} />
      <meta property="og:image:alt" content="Profesioniști și lucrări din construcții pe Blue Card" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={entry.title} />
      <meta name="twitter:description" content={entry.description} />
      <meta name="twitter:image" content={DEFAULT_IMAGE} />

      <script type="application/ld+json">{JSON.stringify(schema)}</script>
    </Helmet>
  );
}
