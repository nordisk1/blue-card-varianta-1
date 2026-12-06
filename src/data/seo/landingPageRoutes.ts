export const seoLandingPageRoutes = [
  {
    slug: 'verificare-meserias',
    title: 'Verificare meseriaș în construcții | Blue Card',
    description: 'Află cum sunt analizate experiența, cunoștințele tehnice, lucrările și referințele unui meseriaș înainte de activarea profilului Blue Card.',
    keywords: ['verificare meseriaș', 'meseriaș verificat construcții', 'profil meseriaș'],
  },
  {
    slug: 'verificare-firme-constructii',
    title: 'Verificare firmă de construcții | Profil profesional Blue Card',
    description: 'Centralează datele unei firme de construcții, serviciile, proiectele executate, administratorul și informațiile comerciale într-un profil Blue Card.',
    keywords: ['verificare firmă construcții', 'firmă construcții profil', 'firme construcții verificate'],
  },
  {
    slug: 'verificare-diriginte-santier',
    title: 'Profil pentru diriginți de șantier | Blue Card',
    description: 'Prezintă experiența, proiectele, competențele și referințele profesionale ale unui diriginte de șantier într-un profil documentat Blue Card.',
    keywords: ['verificare diriginte șantier', 'profil diriginte șantier', 'experiență diriginte'],
  },
  {
    slug: 'cum-functioneaza-verificarea',
    title: 'Cum funcționează verificarea Blue Card | Etape și criterii',
    description: 'Vezi etapele procesului Blue Card: profil, evaluare tehnică, portofoliu, documente, referințe și decizia finală a operatorului.',
    keywords: ['cum funcționează Blue Card', 'etape verificare meseriaș', 'criterii verificare profesionist'],
  },
  {
    slug: 'intrebari-frecvente',
    title: 'Întrebări frecvente Blue Card | Cont, verificare și profil',
    description: 'Răspunsuri despre conturile Blue Card, verificare, profilul public, abonamente, date personale și responsabilitatea platformei.',
    keywords: ['întrebări Blue Card', 'FAQ Blue Card', 'profil meseriaș verificat'],
  },
  {
    slug: 'suport',
    title: 'Suport Blue Card | Cont, verificare și date personale',
    description: 'Contactează echipa Blue Card pentru cont, verificare, profil, abonament, reportarea erorilor și solicitări privind datele personale.',
    keywords: ['suport Blue Card', 'contact Blue Card', 'ajutor cont Blue Card'],
  },
] as const;

export const seoLandingPageRoutesBySlug = new Map(
  seoLandingPageRoutes.map((page) => [page.slug, page]),
);
