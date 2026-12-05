export interface SeoLandingPageData {
  slug: string;
  eyebrow: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: Array<{ title: string; body: string }>;
  criteria: string[];
  faqs: Array<{ question: string; answer: string }>;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  keywords: string[];
}

export const seoLandingPages: SeoLandingPageData[] = [
  {
    slug: 'verificare-meserias',
    eyebrow: 'Profil profesional verificat',
    title: 'Verificare meseriaș în construcții | Blue Card',
    description: 'Află cum sunt analizate experiența, cunoștințele tehnice, lucrările și referințele unui meseriaș înainte de activarea profilului Blue Card.',
    h1: 'Verificare pentru meseriași și specialiști în construcții',
    intro: 'Blue Card reunește informațiile care contează înaintea unei colaborări: meserie, experiență, portofoliu, referințe și comportament profesional.',
    sections: [
      { title: 'Ce evaluăm în dosarul profesional', body: 'Procesul urmărește corectitudinea datelor declarate, experiența relevantă, probele de lucru, calificările disponibile și feedbackul profesional. Verificarea Blue Card nu înlocuiește atestările ori autorizațiile emise de instituțiile competente.' },
      { title: 'De ce contează un profil complet', body: 'Un portofoliu clar și referințe verificabile ajută beneficiarii să înțeleagă ce servicii poți oferi. Profilul public concentrează în aceeași pagină specializarea, localitatea, lucrările și recenziile.' },
    ],
    criteria: ['Chestionar tehnic adaptat meseriei', 'Minim trei lucrări relevante în portofoliu', 'Identitate și date profesionale coerente', 'Referințe contactate acolo unde este cazul', 'Evaluare manuală a informațiilor disponibile'],
    faqs: [
      { question: 'Blue Card este o autorizație oficială?', answer: 'Nu. Blue Card este un serviciu privat de profil și verificare comunitară, nu o autorizație eliberată de autorități sau instituții profesionale.' },
      { question: 'Ce se întâmplă dacă nu am diplomă?', answer: 'Lipsa diplomei nu exclude automat dosarul. Se analizează experiența, portofoliul și informațiile oferite, însă anumite meserii pot necesita calificări legale separate.' },
      { question: 'Pot să-mi actualizez profilul?', answer: 'Da. Profilul și portofoliul pot fi completate din cont, iar modificările trebuie să respecte informarea GDPR și termenii platformei.' },
    ],
    primaryCta: { label: 'Solicită verificarea', href: '/solicita?plan=blue-card' },
    secondaryCta: { label: 'Vezi membrii', href: '/membri' },
    keywords: ['verificare meseriaș', 'meseriaș verificat construcții', 'profil meseriaș'],
  },
  {
    slug: 'verificare-firme-constructii',
    eyebrow: 'Firme și furnizori',
    title: 'Verificare firmă de construcții | Profil profesional Blue Card',
    description: 'Centralează datele unei firme de construcții, serviciile, proiectele executate, administratorul și informațiile comerciale într-un profil Blue Card.',
    h1: 'Verificare și prezentare pentru firme de construcții',
    intro: 'O companie își poate prezenta echipa, serviciile și lucrările într-un profil profesional coerent, ușor de consultat de potențiali colaboratori și beneficiari.',
    sections: [
      { title: 'Informații importante pentru o firmă', body: 'Profilul poate include CUI, administrator, adresă, website, servicii, portofoliu și istoricul lucrărilor. Datele publicate trebuie să fie exacte și aprobate de reprezentantul companiei.' },
      { title: 'Ce diferă față de profilul individual', body: 'Firma poate publica prezentări, produse și servicii, poate gestiona mai multe proiecte și poate face legătura între marca comercială și specialiștii implicați.' },
    ],
    criteria: ['Datele firmei și ale administratorului', 'Domeniul principal de activitate', 'Servicii oferite și capacitate de execuție', 'Proiecte sau lucrări documentate', 'Website și canale oficiale, dacă există'],
    faqs: [
      { question: 'Profilul confirmă că firma este autorizată?', answer: 'Profilul Blue Card nu înlocuiește verificarea în Registrul Comerțului, registrul licențelor sau alte registre publice. Verificați întotdeauna autorizațiile cerute pentru activitatea concretă.' },
      { question: 'O firmă poate publica în Marketplace?', answer: 'Da, în funcție de tipul contului și accesul activ. Produsele, materialele și serviciile trebuie descrise corect și în conformitate cu termenii platformei.' },
    ],
    primaryCta: { label: 'Creează profil de firmă', href: '/cont?mode=signup&type=construction_company' },
    secondaryCta: { label: 'Vezi abonamentele', href: '/solicita?plan=company' },
    keywords: ['verificare firmă construcții', 'firmă construcții profil', 'firme construcții verificate'],
  },
  {
    slug: 'verificare-diriginte-santier',
    eyebrow: 'Responsabilitate și experiență',
    title: 'Profil pentru diriginți de șantier | Blue Card',
    description: 'Prezintă experiența, proiectele, competențele și referințele profesionale ale unui diriginte de șantier într-un profil documentat Blue Card.',
    h1: 'Profil documentat pentru diriginți de șantier',
    intro: 'Rolul dirigintelui presupune experiență tehnică, coordonare și trasabilitate. Blue Card ajută la organizarea informațiilor profesionale care susțin o discuție de colaborare.',
    sections: [
      { title: 'Experiență documentată', body: 'Profilul poate evidenția tipurile de proiecte coordonate, responsabilitățile, specializarea și lucrările reprezentative, fără a substitui verificarea documentelor oficiale.' },
      { title: 'Evaluare responsabilă', body: 'Autorizația de diriginte este emisă și verificată prin instituțiile competente. Blue Card comunică distinct ce este auto-declarat, ce este documentat și ce a fost evaluat pe platformă.' },
    ],
    criteria: ['Experiență în coordonarea proiectelor', 'Tipuri de lucrări și dimensiuni relevante', 'Calificări și documente declarate', 'Referințe profesionale', 'Conduită și feedback comunitar'],
    faqs: [
      { question: 'Blue Card validează dreptul legal de diriginție?', answer: 'Nu. Verificarea autorizației de diriginte trebuie realizată în registrul sau la instituția competentă. Blue Card analizează doar profilul profesional și informațiile furnizate platformei.' },
      { question: 'Pot afișa proiecte confidențiale?', answer: 'Publică doar informații pentru care ai dreptul de publicare. Nu include contracte, date personale ale clienților sau documente protejate fără acord.' },
    ],
    primaryCta: { label: 'Creează profilul', href: '/cont?mode=signup' },
    secondaryCta: { label: 'Cum funcționează verificarea', href: '/cum-functioneaza-verificarea' },
    keywords: ['verificare diriginte șantier', 'profil diriginte șantier', 'experiență diriginte'],
  },
  {
    slug: 'cum-functioneaza-verificarea',
    eyebrow: 'Proces transparent',
    title: 'Cum funcționează verificarea Blue Card | Etape și criterii',
    description: 'Vezi etapele procesului Blue Card: profil, evaluare tehnică, portofoliu, documente, referințe și decizia finală a operatorului.',
    h1: 'Cum funcționează verificarea Blue Card',
    intro: 'Procesul este construit pentru a organiza informațiile profesionale și a reduce incertitudinea. Fiecare etapă are un scop separat, iar limitările verificării sunt comunicate explicit.',
    sections: [
      { title: '1. Crearea profilului', body: 'Utilizatorul declară tipul contului, meseria sau activitatea, localitatea și datele de contact. Toate informările necesare trebuie confirmate separat.' },
      { title: '2. Evaluarea și portofoliul', body: 'Dosarul include chestionare, proiecte sau lucrări relevante, documente dacă sunt disponibile și referințe. Fișierele sensibile ale verificării sunt păstrate în zone private.' },
      { title: '3. Analiza și decizia', body: 'Operatorul uman analizează informațiile disponibile și poate aproba, respinge sau solicita completări. Aprobarea Blue Card nu reprezintă o garanție contractuală.' },
    ],
    criteria: ['Date de cont complete', 'Evaluare a cunoștințelor', 'Portofoliu și informații despre lucrări', 'Verificarea referințelor când este posibil', 'Decizie manuală și posibilitatea de completare'],
    faqs: [
      { question: 'Cât durează analiza?', answer: 'Durata depinde de completitudinea dosarului și de volumul de verificări. Statusul poate fi urmărit din cont.' },
      { question: 'Ce se verifică efectiv?', answer: 'Se verifică consistența informațiilor, proiectele prezentate, cunoștințele tehnice și elementele furnizate. Nu toate documentele sau afirmațiile terților pot fi garantate integral.' },
    ],
    primaryCta: { label: 'Începe verificarea', href: '/solicita' },
    secondaryCta: { label: 'Citește informarea Blue Card', href: '/blue-card' },
    keywords: ['cum funcționează Blue Card', 'etape verificare meseriaș', 'criterii verificare profesionist'],
  },
  {
    slug: 'intrebari-frecvente',
    eyebrow: 'Răspunsuri clare',
    title: 'Întrebări frecvente Blue Card | Cont, verificare și profil',
    description: 'Răspunsuri despre conturile Blue Card, verificare, profilul public, abonamente, date personale și responsabilitatea platformei.',
    h1: 'Întrebări frecvente despre Blue Card',
    intro: 'Află ce reprezintă Blue Card, ce tipuri de date pot deveni publice și cum funcționează profilul profesional înainte de a crea un cont.',
    sections: [
      { title: 'Înainte de a crea contul', body: 'Consultă termenii și informarea privind datele. Pentru profesioniști, profilul poate afișa numele, meseria, localitatea, telefonul și portofoliul.' },
      { title: 'În timpul verificării', body: 'Completează informații reale și documente pe care ai dreptul să le folosești. Operatorul poate cere clarificări fără a garanta aprobarea automată.' },
    ],
    criteria: ['Cont și autentificare', 'Profil public și portofoliu', 'Blue Card și abonamente', 'Date personale și contactare', 'Verificare, recenzii și responsabilitate'],
    faqs: [
      { question: 'Este Blue Card o atestare oficială?', answer: 'Nu. Este un serviciu digital privat. Autorizațiile, autoritățile și diplomele oficiale trebuie verificate separat.' },
      { question: 'Când sunt publice datele de contact?', answer: 'Datele declarate explicit și bifate în acord pot apărea în profilul public. Textul exact al acordului este prezentat obligatoriu la crearea contului.' },
      { question: 'Cum șterg contul?', answer: 'Poți solicita ștergerea din cont, cu excepțiile legale pentru evidențe și perioade plătite. Pașii sunt descriși în informarea privind datele.' },
      { question: 'Ce fac dacă observ date incorecte?', answer: 'Utilizează canalele de raportare sau contactează operatorul la adresa afișată în paginile legale.' },
    ],
    primaryCta: { label: 'Vezi cum funcționează', href: '/cum-functioneaza-verificarea' },
    secondaryCta: { label: 'Contactează suportul', href: '/suport' },
    keywords: ['întrebări Blue Card', 'FAQ Blue Card', 'profil meseriaș verificat'],
  },
  {
    slug: 'suport',
    eyebrow: 'Ajutor și solicitări',
    title: 'Suport Blue Card | Cont, verificare și date personale',
    description: 'Contactează echipa Blue Card pentru cont, verificare, profil, abonament, reportarea erorilor și solicitări privind datele personale.',
    h1: 'Suport Blue Card',
    intro: 'Pentru solicitări tehnice, comerciale sau privind datele personale, indică subiectul și informațiile necesare fără a trimite parole sau date de card.',
    sections: [
      { title: 'Pentru probleme de cont', body: 'Menționează adresa de email asociată contului, pagina afectată, mesajul de eroare și momentul apariției. Nu trimite parola prin email.' },
      { title: 'Pentru verificare și profil', body: 'Precizează numele profilului, tipul contului și tipul de completare necesar. Pentru documente sensibile, urmează fluxul securizat disponibil în cont.' },
      { title: 'Pentru GDPR și date personale', body: 'Poți solicita acces, rectificare, ștergere, restricționare sau portabilitate. Operatorul identifică solicitantul înainte de divulgarea informațiilor.' },
    ],
    criteria: ['Cont și autentificare', 'Verificare Blue Card', 'Abonamente și plăți', 'Profiluri sau conținut incorect', 'Date personale și confidențialitate'],
    faqs: [
      { question: 'Prin ce canal primesc răspuns?', answer: 'Solicitările pot fi trimise prin email la nordiskgrup@gmail.com sau folosind canalul telefonic publicat pentru situații care necesită clarificare.' },
      { question: 'Pot trimite parole sau datele cardului?', answer: 'Nu. Echipa nu solicită parola contului, PIN, coduri de securitate sau date complete ale cardului.' },
    ],
    primaryCta: { label: 'Scrie pe email', href: 'mailto:nordiskgrup@gmail.com' },
    secondaryCta: { label: 'Citește întrebările frecvente', href: '/intrebari-frecvente' },
    keywords: ['suport Blue Card', 'contact Blue Card', 'ajutor cont Blue Card'],
  },
];

export const seoLandingPagesBySlug = new Map(seoLandingPages.map((page) => [page.slug, page]));
