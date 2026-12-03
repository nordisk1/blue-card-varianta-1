import type { MagazineArticle } from '@/types/magazine';

export const initialMagazineArticles: MagazineArticle[] = [
  {
    id: 'art-1',
    slug: 'reportaj-turnare-radier-cluj',
    title: 'Reportaj în direct: Turnarea radierului general de 1.800 mc la noul parc tehnologic din Cluj-Napoca',
    lead: 'O operațiune logistică de 28 de ore neîntrerupte, cu 3 stații de betoane mobilizate și 4 pompe de 48m lucrând în tandem.',
    content: `Am fost prezenți pe șantierul noului Parc Tehnologic din Cluj-Napoca, unde echipa de constructori a finalizat cu succes turnarea radierului general al clădirii principale.

### Provocările tehnice ale turnării
Proiectul a impus utilizarea unui beton de clasă C30/37 cu aditivi întârzietori de priză și reducere a contracției termice, având în vedere grosimea de 1,60 m a radierului. Pentru a preveni apariția fisurilor din căldura de hidratare:
- S-au instalat 12 senzori de temperatură în masa betonului.
- S-a asigurat o rată continuă de pompare de 65 mc/oră.
- S-au aplicat membrane de protecție termică și stropire controlată imediat după elicopterizare.

Șeful de șantier, ing. Radu Voinea (membru Blue Card): „Coordonarea a fost cheia succesului. Fără meșteri calificați care știu exact cum se vibrează betonul masiv fără segregare, riscul de goluri ar fi fost uriaș. Echipa atestată Blue Card a făcut diferența.”

Lucrările continuă în ritm alert cu armarea stâlpilor și diafragmelor subsolului 2.`,
    category: 'reportage',
    site_location: 'Șantier Tech Park, Calea Someșeni',
    county: 'Cluj',
    author_name: 'Ing. Mihai Stănescu',
    author_role: 'Reporter Șantiere Transilvania',
    image_url: 'https://images.unsplash.com/photo-1541888946425-d0fbb1861593?auto=format&fit=crop&w=1200&q=80',
    is_sponsored: false,
    views_count: 1420,
    likes_count: 88,
    created_at: new Date(Date.now() - 3600000 * 14).toISOString(),
  },
  {
    id: 'art-2',
    slug: 'stire-normative-siguranta-foc',
    title: 'Știre: Modificări majore în normativele privind siguranța la foc și căile de evacuare pe șantierele rezidențiale',
    lead: 'Inspectoratele pentru Situații de Urgență au demarat o amplă campanie de verificări privind organizarea de șantier și stocarea substanțelor inflamabile.',
    content: `Începând cu această lună, toate șantierele de construcții civile cu mai mult de 25 de lucrători activi concomitent trebuie să actualizeze planul de securitate și sănătate în muncă (SSM) conform noilor cerințe ale normativului P118.

### Principalele puncte verificate de inspectori:
1. **Separarea depozitelor de materiale:** Izolatorii termici din polistiren, membranele bituminoase și buteliile de gaz trebuie depozitate la minimum 15 metri de structura clădirii în execuție.
2. **Căi de evacuare degajate:** Scările temporare și rampele de acces trebuie menținute permanent libere de moloz și iluminate corespunzător la fiecare nivel.
3. **Puncte de primă intervenție:** Echiparea cu stingătoare cu pulbere de 6kg verificate la zi la fiecare nivel și în zona tablourilor electrice temporare.

Recomandăm tuturor maiștrilor și coordonatorilor de șantier să parcurgă periodic chestionarele gratuite de protecția muncii disponibile pe platforma Blue Card pentru a menține echipele instruite și la curent cu legislația.`,
    category: 'news',
    site_location: 'Nivel național',
    county: 'București',
    author_name: 'Redacția Blue Card',
    author_role: 'Departament Juridic & SSM',
    image_url: 'https://images.unsplash.com/photo-1504307651554-6691fc971203?auto=format&fit=crop&w=1200&q=80',
    is_sponsored: false,
    views_count: 2310,
    likes_count: 114,
    created_at: new Date(Date.now() - 3600000 * 36).toISOString(),
  },
  {
    id: 'art-3',
    slug: 'advertorial-cofraje-modulare-alufix',
    title: 'Advertorial: Tehnologia cofrajelor modulare Alufix Pro – reduce cu 45% timpul de execuție la diafragme și stâlpi',
    lead: 'Soluția ușoară din aluminiu dur de aviație care poate fi manevrată de doar doi muncitori fără macara de șantier.',
    content: `Fiecare zi de întârziere pe un șantier aduce costuri uriașe de utilaje, regie și forță de muncă. În construcțiile moderne, viteza de cofrare dictează ritmul general al întregii structuri.

Sistemul de cofrare modular **Alufix Pro** aduce o inovație mult așteptată pe piața din România:
- **Greutate redusă:** Panourile cântăresc doar 21 kg/mp, fiind complet independente de macaraua de șantier.
- **Presiune hidrostatică:** Rezistă până la 60 kN/mp la betonare proaspătă, conform normelor europene DIN 18218.
- **Față cofrantă durabilă:** Placaj tego acoperit cu rășină fenolică de 220 g/mp, garantat pentru peste 70 de cicluri de refolosire.

### Ofertă specială pentru membrii comunității Blue Card
Companiile și meseriașii înregistrați pe platforma Blue Card beneficiază de o reducere exclusivă de 15% la achiziție sau condiții preferențiale de închiriere cu transport gratuit direct pe șantier la comenzi de peste 100 mp.`,
    category: 'advertorial',
    site_location: 'Furnizor Echipamente Industriale',
    county: 'Ilfov',
    author_name: 'Alufix Industrial Systems',
    author_role: 'Partener Comercial Verificat',
    image_url: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=1200&q=80',
    external_link: 'https://alufix-systems.ro/bluecard-promo',
    is_sponsored: true,
    views_count: 3120,
    likes_count: 67,
    created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
  },
  {
    id: 'art-4',
    slug: 'reportaj-autostrada-a7-grinzi',
    title: 'Reportaj de pe Autostrada Moldovei A7: Montarea grinzilor gigant de 40 de metri pe viaductul peste râul Râmnic',
    lead: 'O demonstrație de măiestrie inginerească românească: macarale de 500 de tone ridicând elemente de 75 de tone cu o precizie milimetrică.',
    content: `Am urmărit de la sol una dintre cele mai spectaculoase etape din construcția Lotului 2 al Autostrăzii A7: lansarea grinzilor de beton precomprimat pe culeea 1 a viaductului.

Fiecare grindă are o lungime de 40 de metri și cântărește 75 de tone. Pentru poziționarea lor pe aparatele de reazem din neopren armat, s-a operat cu o toleranță de montaj de sub 3 milimetri.

„Aparatele topografice de mare precizie și coordonarea radio impecabilă între macaragist și echipa de dulgheri-montatori fac ca totul să pară simplu. În realitate, vântul de peste 30 km/h a impus amânarea montajului cu câteva ore pentru a garanta siguranța absolută a oamenilor”, explică maistrul coordonator.

Lotul avansează conform graficului, termenul estimat de finalizare a suprastructurii fiind sfârșitul lunii viitoare.`,
    category: 'reportage',
    site_location: 'Șantier Autostrada A7, Viaduct km 32+400',
    county: 'Vrancea',
    author_name: 'Cristian Damian',
    author_role: 'Reporter Teren Blue Card',
    image_url: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80',
    is_sponsored: false,
    views_count: 4890,
    likes_count: 245,
    created_at: new Date(Date.now() - 3600000 * 72).toISOString(),
  },
  {
    id: 'art-5',
    slug: 'reclama-fasonare-otel-beton',
    title: 'Reclamă: Serviciu mobil de debitare și fasonare a oțelului beton direct în șantier – livrare cu certificat de conformitate 3.1',
    lead: 'Elimină pierderile de material prin debitare computerizată pe șantier. Fier BST 500S disponibil permanent în stoc.',
    content: `De ce să plătești transporturi multiple și să pierzi timp fasonând manual la banc?

**SteelTech Construct** aduce atelierele mobile de fasonare direct pe șantierul tău:
- Fasonare automată etrieri și bare până la diametrul de 32 mm.
- Reducere a pierderilor de oțel de la media de 8-10% la sub 1,5%.
- Trasabilitate completă cu etichetare pe mărci de carcase și etaje.
- Livrare la termen conform graficului de execuție, fără aglomerarea spațiului din șantier.

Contactează echipa noastră dedicată constructorilor din rețeaua Blue Card pentru o cotație gratuită bazată pe extrasul de armătură al proiectului tău!`,
    category: 'advertorial',
    site_location: 'Toate regiunile din România',
    county: 'Prahova',
    author_name: 'SteelTech Construct Solutions',
    author_role: 'Furnizor Autorizat Oțel Beton',
    image_url: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=1200&q=80',
    external_link: 'https://steeltech-armaturi.ro',
    is_sponsored: true,
    views_count: 1840,
    likes_count: 42,
    created_at: new Date(Date.now() - 3600000 * 96).toISOString(),
  },
  {
    id: 'art-6',
    slug: 'tehnologii-tencuieli-mecanizate',
    title: 'Tehnologii & Materiale: De ce tencuielile mecanizate pe bază de ipsos cu perlit înlocuiesc treptat tencuiala clasică de ciment',
    lead: 'Analiză comparativă de cost, timp de uscare și coeficient de transfer termic realizată pe un eșantion de 12 șantiere rezidențiale.',
    content: `Trecerea către soluțiile de tencuială mecanizată predozată a accelerat puternic în ultimii doi ani în România, pe fondul deficitului de forță de muncă și al cerințelor de predare rapidă a finisajelor interioare.

### Rezultatele testelor comparative:
- **Randament de aplicare:** O echipă de 3 aplicatori mecanizați atinge între 120 și 180 mp/zi cu mașină de tencuit continuă, față de maximum 35-40 mp/zi la gletuire și tencuire manuală clasică.
- **Uscare și finisaj:** Suprafața este pregătită pentru amorsare și zugrăvire după numai 7-10 zile, eliminând stratul suplimentar de glet de încărcare.
- **Reglarea umidității:** Conținutul de perlit expandat conferă o micro-porozitate care absoarbe excesul de vapori și previne apariția igrasiei pe pereții exteriori.

Meseriașii finisori atestați Blue Card recomandă însă o atenție sporită la amorsarea suporturilor de beton cu amorsă de contact cu nisip de cuarț (Betonkontakt) pentru a preveni exfolierea tencuielii în timp.`,
    category: 'tech',
    site_location: 'Șantiere Brașov & Sibiu',
    county: 'Brașov',
    author_name: 'Mihai Dobre',
    author_role: 'Consultant Tehnic Finisaje',
    image_url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
    is_sponsored: false,
    views_count: 3760,
    likes_count: 198,
    created_at: new Date(Date.now() - 3600000 * 120).toISOString(),
  },
];
