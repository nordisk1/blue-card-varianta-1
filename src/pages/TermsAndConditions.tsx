import { AlertTriangle, BadgeInfo, CheckCircle2, CreditCard, FileText, ShieldAlert, Users } from 'lucide-react';
import { Helmet } from 'react-helmet-async';

const sections = [
  {
    id: 'natura-platformei',
    icon: ShieldAlert,
    title: '1. Ce este Blue Card',
    summary: 'Serviciu digital privat, comunitar și neoficial.',
    paragraphs: [
      'Blue Card este o platformă online pentru profiluri profesionale, portofolii, comunitate, anunțuri, conținut și servicii din domeniul construcțiilor. Sistemul virtual Blue Card organizează informațiile și interacțiunile din platformă.',
      'Blue Card nu este emis de stat, nu este autorizat de o instituție publică și nu reprezintă o atestare oficială, licență, diplomă, aviz, autorizație, calificare profesională ori adeverință legală.',
      'Verificarea și aprobarea din platformă descriu un proces intern al operatorului. Ele nu înlocuiesc obligațiile legale, verificările tehnice, autorizarea de construire, proiectarea, recepția lucrărilor, normele de SSM sau controlul autorităților.',
    ],
  },
  {
    id: 'sindicat',
    icon: Users,
    title: '2. Sindicatul Virtual',
    summary: 'Sistem privat de comunitate, nu sindicat recunoscut legal.',
    paragraphs: [
      'Sindicatul Virtual este o denumire comercială pentru funcții comunitare precum codul de onoare, raportări, voturi interne și reprezentare digitală în platformă.',
      'Nu este un sindicat înființat conform legislației muncii, nu negociază contracte colective, nu reprezintă oficial salariații și nu poate fi confundat cu o organizație sindicală, asociație profesională sau autoritate publică.',
    ],
  },
  {
    id: 'conturi',
    icon: CheckCircle2,
    title: '3. Cont, profil și informații publicate',
    summary: 'Utilizatorul răspunde pentru datele și materialele sale.',
    paragraphs: [
      'Completează numai date reale și actuale. Profilul public poate conține nume, fotografie, meserie, județ, telefon, descriere, servicii și portofoliu.',
      'Profilul completat poate funcționa ca o carte de vizită publică pentru prezentarea serviciilor tale pe Blue Card și poate fi indexat de motoarele de căutare, în funcție de starea contului.',
      'Nu publica informații ale altor persoane fără drept, documente confidențiale, conținut ofensator, fotografii fără acordurile necesare ori materiale care încalcă legea.',
      'Operatorul poate cere clarificări, limita vizibilitatea sau suspenda contul și conținutul care nu respectă regulile. Ștergerea definitivă a contului elimină datele asociate conform funcționalităților și obligațiilor tehnice aplicabile.',
    ],
  },
  {
    id: 'verificare',
    icon: BadgeInfo,
    title: '4. Verificare, recenzii, puncte și stele',
    summary: 'Indicatori interni, nu garanții ale calității viitoare.',
    paragraphs: [
      'Verificarea poate include chestionare, documente declarate, fotografii, portofoliu și referințe contactate manual. Promovarea chestionarului nu garantează aprobarea.',
      'Punctele, recompensele, aprecierile și stelele sunt indicatori virtuali ai activității și reputației în platformă. Nu sunt bani, titluri profesionale, acte juridice sau garanții de calitate.',
      'Recenziile exprimă opiniile utilizatorilor. Operatorul nu garantează autenticitatea absolută a fiecărei afirmații și nu este răspunzător pentru deciziile comerciale bazate exclusiv pe profiluri, puncte ori recenzii.',
    ],
  },
  {
    id: 'plati',
    icon: CreditCard,
    title: '5. Abonamente, Marketplace și plăți',
    summary: 'Plățile sunt procesate prin Stripe; accesul depinde de plan.',
    paragraphs: [
      'Funcțiile, prețurile și limitele sunt cele afișate în momentul comenzii. Abonamentele se reînnoiesc automat lunar; fiecare reînnoire reprezintă prelungirea raportului contractual pentru încă o lună. Titularul poate solicita oprirea reînnoirii contactând firma. Activarea depinde de confirmarea plății de către Stripe, nu doar de revenirea în pagină.',
      'Ștergerea automată a contului este prevăzută după oprirea reînnoirii și expirarea perioadei plătite; această funcție nu este încă disponibilă. Solicitările privind datele personale pot fi trimise oricând firmei și vor fi analizate separat.',
      'Marketplace-ul facilitează afișarea de anunțuri și informații. Platforma nu este în mod obligatoriu vânzător, angajator, contractor, intermediar juridic sau parte în contractul dintre utilizatori.',
      'Când este aplicabil, dreptul la retragere și rambursare este analizat conform legii, naturii serviciului digital și confirmării deja furnizate în interfața de plată. Pentru solicitări folosește datele de contact afișate.',
    ],
  },
  {
    id: 'feed',
    icon: FileText,
    title: '6. Feed, Revistă, întrebări și conținut',
    summary: 'Conținut informativ, cu responsabilitate individuală.',
    paragraphs: [
      'Postările, răspunsurile și articolele reprezintă informații sau opinii ale autorilor. Ele nu înlocuiesc consultanța unui inginer, arhitect, electrician autorizat, instalator autorizat, avocat, instituție publică ori alt profesionist competent.',
      'Articolele din Revistă pot fi verificate înainte de publicare, dar aprobarea editorială nu transformă conținutul într-o normă oficială. Utilizatorul păstrează responsabilitatea pentru aplicarea corectă a informațiilor.',
      'Păstrând drepturile asupra materialelor proprii, utilizatorul acordă platformei permisiunea necesară pentru stocarea și afișarea lor în funcțiile comunitare: profil, Feed, Marketplace sau Revistă.',
    ],
  },
  {
    id: 'securitate',
    icon: AlertTriangle,
    title: '7. Siguranță, lucrări și decizii',
    summary: 'Aplicarea în șantier trebuie făcută responsabil și cu specialiști.',
    paragraphs: [
      'Chestionarele sunt educative și nu reprezintă instructaj SSM, autorizare, calificare sau evaluare practică. O lucrare reală necesită proiecte, norme, evaluări de risc, echipamente și persoane competente.',
      'Blue Card nu garantează calitatea, termenul, siguranța sau rezultatul unei lucrări și nu poate înlocui verificarea proiectului, contractelor, autorizațiilor, materialelor ori referințelor înainte de colaborare.',
      'În caz de urgență sau pericol, oprește activitatea și contactează serviciile sau specialiștii competenți. Platforma nu oferă intervenție tehnică de urgență.',
    ],
  },
  {
    id: 'date',
    icon: ShieldAlert,
    title: '8. Date, cookie-uri și contact',
    summary: 'Datele sunt folosite pentru funcționarea serviciilor alese.',
    paragraphs: [
      'Platforma folosește stocare tehnică pentru autentificare și funcții esențiale. Analiza opțională și shortcut-ul pe telefon pot fi controlate din „Preferințe”.',
      'Datele publice din profil pot fi afișate în pagini publice, motoare de căutare și sitemap, conform setărilor și rolului respectivului conținut.',
      'Pentru întrebări, drepturi privind datele, retractări sau solicitări administrative: nordiskgrup@gmail.com.',
    ],
  },
];

export default function TermsAndConditions() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <Helmet>
        <title>Termeni și condiții | Blue Card România</title>
        <meta
          name="description"
          content="Termeni clari pentru platforma virtuală Blue Card: servicii private, verificări interne, Sindicat Virtual, comunitate, plăți, date și limitarea responsabilității."
        />
      </Helmet>

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-16">
        <header className="rounded-3xl bg-gradient-to-br from-brand-950 via-brand-800 to-brand-600 px-6 py-10 text-white shadow-lg sm:px-12 sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-100">
            Termeni și condiții
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-black leading-tight sm:text-5xl">
            Reguli clare pentru folosirea platformei Blue Card
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-brand-50 sm:text-base">
            Acest document explică ce oferă platforma, ce înseamnă verificările interne
            și cum trebuie utilizate funcțiile comunității.
          </p>
          <div className="mt-6 rounded-2xl border border-amber-300/40 bg-amber-400/15 p-4 text-sm leading-relaxed text-amber-50">
            <strong>Important:</strong> Blue Card și Sindicatul Virtual sunt servicii
            digitale private, virtuale și neoficiale. Nu reprezintă instituții ale
            statului, organisme sindicale recunoscute legal, calificări ori autorizații
            profesionale.
          </div>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          <nav className="lg:sticky lg:top-24 lg:self-start" aria-label="Cuprins termeni">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="px-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                Cuprins
              </p>
              <div className="mt-2 space-y-1">
                {sections.map(({ id, title }) => (
                  <a
                    key={id}
                    href={`#${id}`}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700"
                  >
                    {title}
                  </a>
                ))}
              </div>
            </div>
          </nav>

          <div className="space-y-5">
            {sections.map(({ id, icon: Icon, title, summary, paragraphs }) => (
              <section
                key={id}
                id={id}
                className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
              >
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">{title}</h2>
                    <p className="mt-1 text-sm font-semibold text-brand-700">{summary}</p>
                  </div>
                </div>
                <div className="mt-5 space-y-4 text-[15px] leading-7 text-slate-600 sm:text-base">
                  {paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}

            <div className="rounded-2xl border border-brand-200 bg-brand-50 p-6 text-sm leading-relaxed text-brand-950">
              <p className="font-bold">Acceptarea termenilor</p>
              <p className="mt-2">
                Prin utilizarea platformei, crearea contului sau finalizarea unei
                operațiuni declară că ai citit și înțeles aceste reguli. Dacă nu ești
                de acord, oprește utilizarea serviciului.
              </p>
              <p className="mt-3 text-xs text-brand-800">
                Ultima actualizare: 4 decembrie 2026 · Contact:
                nordiskgrup@gmail.com
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
