export interface DemoListing {
  title: string;
  description: string;
  price: string;
  category: string;
  condition?: string;
  image: string;
}

export interface DemoPost {
  title: string;
  body: string;
  workMode: 'solo' | 'team';
  workModeLabel: string;
  image: string;
  images: [string, string];
  category: string;
}

export interface DemoProfile {
  slug: string;
  name: string;
  accountType: string;
  plan: string;
  location: string;
  profession: string;
  avatar: string;
  cover: string;
  bio: string;
  services: string[];
  posts: DemoPost[];
  gallery: { title: string; image: string }[];
  listings: DemoListing[];
}

const image = (id: string, width = 1000) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

export const demoProfiles: DemoProfile[] = [
  {
    slug: 'bogdan-ionescu',
    name: 'Bogdan Ionescu',
    accountType: 'Persoană fizică',
    plan: 'Membru Blue Card · 100 lei/lună',
    location: 'Otopeni, Ilfov',
    profession: 'Electrician autorizat & Smart Home',
    avatar: image('photo-1507003211169-0a1dd7228f2d', 400),
    cover: image('photo-1621905251189-08b45d6a269e', 1400),
    bio: 'Electrician autorizat cu 11 ani de experiență pe șantiere de vile și ansambluri rezidențiale. Verificat manual Blue Card. Execut circuite electrice de la zero, tablouri trifazate cu protecții diferențiale, branșamente și automatizări pentru case inteligente.',
    services: [
      'Tablouri electrice trifazate și monofazate',
      'Instalații smart home și automatizări',
      'Circuite dedicate pentru pompe de căldură și stații EV',
      'Măsurători împământare și buletine PRAM',
    ],
    posts: [
      {
        title: 'Execuție tablou electric trifazat 72 module și circuite tavan vilă P+1E',
        body: 'Lucrez singur la acest proiect de la zero. Astăzi am finalizat cablarea tabloului principal cu protecții diferențiale de 30mA pe fiecare zonă umedă și descărcătoare de supratensiune Clasa II Schneider. Traseele pe tavan sunt trase în tuburi ignifuge fără doze îngropate inaccesibile. Toate circuitele au fost verificate cu multimetrul și etichetate conform schemei monofilare.',
        workMode: 'solo',
        workModeLabel: 'Execuție singur (individual)',
        image: image('photo-1621905251189-08b45d6a269e'),
        images: [
          'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1000&q=80',
        ],
        category: 'Lucrare în curs de execuție',
      },
    ],
    gallery: [
      { title: 'Tablou electric Schneider 72 module', image: image('photo-1621905251189-08b45d6a269e') },
      { title: 'Trasee cabluri tavan în tub ignifug', image: image('photo-1558494949-ef010cbdcc31') },
      { title: 'Branșament și protecții diferențiale', image: image('photo-1581092160562-40aa08e78837') },
    ],
    listings: [
      {
        title: 'Clește ampermetric & multimetru Fluke 325 True-RMS (Nou în cutie sigilată)',
        description: 'Instrument profesional nou, sigilat din fabrică, cu certificat de calibrare inclus. Măsoară curent AC/DC până la 400A, tensiune până la 600V, frecvență, rezistență și temperatură de contact. Vine cu geantă de transport originală și cabluri de testare siliconice.',
        price: '1.250 lei',
        category: 'Unelte',
        condition: 'Scule Noi · Sigilate din fabrică',
        image: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=1000&q=80',
      },
    ],
  },
  {
    slug: 'marius-cazacu',
    name: 'Marius Cazacu',
    accountType: 'Persoană fizică',
    plan: 'Membru Sindicat Virtual · 150 lei/lună',
    location: 'Gura Humorului, Suceava',
    profession: 'Dulgher & Montator Acoperișuri',
    avatar: image('photo-1500648767791-00dcc994a43e', 400),
    cover: image('photo-1513694203232-719a280e022f', 1400),
    bio: 'Meșter dulgher din Bucovina cu experiență de peste 14 ani în structuri din lemn, mansardări și acoperișuri durabile. Verificat Blue Card și membru în Sindicatul Virtual. Lucrez împreună cu o echipă sudată de 3 dulgheri, respectând normele de siguranță și îmbinările tradiționale consolidate.',
    services: [
      'Șarpante lemn masiv și lamelar',
      'Astereală ventilată și termoizolație acoperiș',
      'Montaj tablă fălțuită și țiglă ceramică',
      'Construcție foișoare și terase acoperite',
    ],
    posts: [
      {
        title: 'Ridicarea unei șarpante în 4 ape și astereală dublă la o pensiune turistică',
        body: 'Lucrăm în echipă de 3 dulgheri pe un acoperiș cu deschidere de 16 metri. În 4 zile am montat cosoroabele ancorate chimic, scaunele, panele intermediare și căpriorii din molid uscat tratat antifungic și ignifug. Am montat folia anticondens de 160g și am bătut caroiajul dublu de șipci pentru a asigura canalul optim de ventilare.',
        workMode: 'team',
        workModeLabel: 'Execuție în echipă (3 dulgheri)',
        image: image('photo-1513694203232-719a280e022f'),
        images: [
          'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1000&q=80',
        ],
        category: 'Lucrare în curs de execuție',
      },
    ],
    gallery: [
      { title: 'Șarpantă în 4 ape din molid tratat', image: image('photo-1513694203232-719a280e022f') },
      { title: 'Astereală ventilată și montaj folie', image: image('photo-1503387762-592deb58ef4e') },
      { title: 'Îmbinare căpriori pe coamă', image: image('photo-1504307651254-35680f356dfd') },
    ],
    listings: [
      {
        title: 'Pistol pneumatic de bătut cuie pentru astereală Paslode F350S (Nou sigilat)',
        description: 'Pistol profesional nou pentru cuie în bandă de hârtie la 34 de grade (lungime 50-90 mm). Corp robust din magneziu, adâncime de bătaie reglabilă fără cheie, sistem anti-tragere în gol. Pachetul este complet în cutie sigilată, cu ochelari de protecție și lubrifiant.',
        price: '2.150 lei',
        category: 'Unelte',
        condition: 'Scule Noi · Sigilate din fabrică',
        image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1000&q=80',
      },
    ],
  },
  {
    slug: 'florin-radu',
    name: 'Florin Radu',
    accountType: 'Persoană fizică',
    plan: 'Membru Blue Card · 100 lei/lună',
    location: 'Timișoara, Timiș',
    profession: 'Faianțar & Montator Plăci Mari',
    avatar: image('photo-1506794778202-cad84cf45f1d', 400),
    cover: image('photo-1600566753086-00f18fb6b3ea', 1400),
    bio: 'Specialist în finisaje ceramice premium și plăci de mari dimensiuni (120x60, 120x120 cm). Meșter verificat Blue Card. Folosesc echipamente de tăiere cu diamant, sisteme profesionale de autonivelare și chituire epoxidică bicomponentă pentru băi fără compromis.',
    services: [
      'Placări gresie porțelanată mari dimensiuni',
      'Tăieturi jolly la 45 grade șlefuite fin',
      'Hidroizolații sub placaj cu bandă etanșare',
      'Chituiri epoxidice rezistente la mucegai',
    ],
    posts: [
      {
        title: 'Placare baie matrimonială cu plăci porțelanate 120x60 cm și nișă LED',
        body: 'Lucrez singur pentru a controla fiecare îmbinare milimetrică. Am aplicat două straturi de hidroizolație flexibilă cu bandă la toate colțurile. Montajul plăcilor mari se face prin metoda dublei ungeri (pe perete și pe dosul plăcii) cu adeziv flexibil C2TE S1 și distanțiere autonivelante. Muchiile nișei sunt teșite la 45° fără profile de plastic.',
        workMode: 'solo',
        workModeLabel: 'Execuție singur (individual)',
        image: image('photo-1600566753086-00f18fb6b3ea'),
        images: [
          'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80',
        ],
        category: 'Lucrare în curs de execuție',
      },
    ],
    gallery: [
      { title: 'Placare gresie porțelanată 120x60', image: image('photo-1600566753086-00f18fb6b3ea') },
      { title: 'Finisaj colț jolly la 45 grade', image: image('photo-1600607687920-4e2a09cf159d') },
      { title: 'Nișă pentru duș fără profil', image: image('photo-1600607687939-ce8a6c25118c') },
    ],
    listings: [
      {
        title: 'Dispozitiv profesional manual de tăiat gresie Montolit Masterpiuma 75P3 (Nou în cutie)',
        description: 'Mașină profesională de tăiat gresie și faianță nouă în cutia originală, capacitate de tăiere până la 75 cm. Structură rigidă din aluminiu turnat sub presiune, rotiță din carbură de wolfram cu titan, riglă gradată cu reglaj la 45 grade și lubrifiere integrată.',
        price: '1.850 lei',
        category: 'Unelte',
        condition: 'Scule Noi · Sigilate din fabrică',
        image: 'https://images.unsplash.com/photo-1581147036324-c1c89c2c8a9c?auto=format&fit=crop&w=1000&q=80',
      },
    ],
  },
  {
    slug: 'gheorghe-moraru',
    name: 'Gheorghe Moraru',
    accountType: 'Persoană fizică',
    plan: 'Membru Blue Card · 100 lei/lună',
    location: 'Mamaia Nord, Constanța',
    profession: 'Fierar betonist & Structurist',
    avatar: image('photo-1560250097-0b93528c311a', 400),
    cover: image('photo-1541888946425-d0fbb1861593', 1400),
    bio: 'Fierar betonist cu 18 ani pe șantiere rezidențiale și comerciale de pe litoral. Respect proiectele de rezistență, lungimile de suprapunere și distanțierea optimă a armăturilor. Lucrez în echipă specializată de fierari pentru execuție rapidă și sigură.',
    services: [
      'Fasonare și legare carcase stâlpi și grinzi',
      'Armare plăci peste parter și etaje',
      'Cofrare și montaj distanțiere beton/plastic',
      'Consolidări structurale conform proiect',
    ],
    posts: [
      {
        title: 'Armare carcase stâlpi și placă peste demisol la imobil rezidențial D+P+2E',
        body: 'Suntem o echipă de 4 fierari betoniști pe acest șantier. Am fasonat și legat peste 8,5 tone de oțel striat BST 500S. Astăzi am finalizat carcasele pentru stâlpii perimetrali și dubla plasă a plăcii peste demisol, asigurând acoperirea de 3 cm de beton cu distanțiere de înaltă rezistență.',
        workMode: 'team',
        workModeLabel: 'Execuție în echipă (4 meseriași)',
        image: image('photo-1541888946425-d0fbb1861593'),
        images: [
          'https://images.unsplash.com/photo-1541888946425-d0fbb1861593?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=1000&q=80',
        ],
        category: 'Lucrare în curs de execuție',
      },
    ],
    gallery: [
      { title: 'Carcase stâlpi legate cu sârmă dublă', image: image('photo-1541888946425-d0fbb1861593') },
      { title: 'Armătură placă pregătită pentru turnare', image: image('photo-1578575437130-527eed3abbec') },
      { title: 'Verificare axare și verticalitate', image: image('photo-1541888946425-d81bb19240f5') },
    ],
    listings: [
      {
        title: 'Mașină automată portabilă de legat fier beton cu 2 acumulatori 18V (Nouă în trusă)',
        description: 'Aparat nou, nefolosit, în geantă rigidă de transport. Leagă armături de 8-34 mm în mai puțin de 0,8 secunde per nod. Pachetul conține unealta, 2 acumulatori Li-ion 18V 3.0Ah, încărcător rapid și 4 role de sârmă zincată. Garanție 24 luni.',
        price: '2.400 lei',
        category: 'Unelte',
        condition: 'Scule Noi · Sigilate din fabrică',
        image: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=1000&q=80',
      },
    ],
  },
  {
    slug: 'dan-vladescu',
    name: 'Dan Vlădescu',
    accountType: 'Persoană fizică',
    plan: 'Membru Sindicat Virtual · 150 lei/lună',
    location: 'Săcele, Brașov',
    profession: 'Instalator Sanitar & Pompe de Căldură',
    avatar: image('photo-1580489944761-15a19d654956', 400),
    cover: image('photo-1621905251918-48416bd8575a', 1400),
    bio: 'Tehnician de instalații termice și sanitare, atestat Blue Card. Proiectez și execut camere tehnice curate, echilibrate hidraulic, cu pompe de căldură aer-apă și distribuitoare de încălzire în pardoseală testate la presiune.',
    services: [
      'Montaj pompe de căldură aer-apă și sol-apă',
      'Încălzire în pardoseală cu reglaj pe zone',
      'Camere tehnice cu butelie de egalizare și boilere inox',
      'Instalații sanitare din cupru și multistrat sertizat',
    ],
    posts: [
      {
        title: 'Montaj cameră tehnică completă cu pompă de căldură 12kW și 16 circuite pardoseală',
        body: 'Lucrăm în echipă de 2 instalatori la această vilă din Săcele. Am realizat legăturile hidraulice pe țeavă de cupru sertizată de 28 mm, am montat butelia de egalizare a presiunilor de 100 litri, filtrul magnetic Spirotech și boilerul bivalent de 300L. Instalația a fost spălată, umplută cu agent termic și probată la 3,5 bar timp de 24 ore.',
        workMode: 'team',
        workModeLabel: 'Execuție în echipă (2 instalatori)',
        image: image('photo-1621905251918-48416bd8575a'),
        images: [
          'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=1000&q=80',
        ],
        category: 'Lucrare în curs de execuție',
      },
    ],
    gallery: [
      { title: 'Cameră tehnică cupru sertizat', image: image('photo-1621905251918-48416bd8575a') },
      { title: 'Distribuitor pardoseală cu debitmetre', image: image('photo-1581092160562-40aa08e78837') },
      { title: 'Conectare pompă de căldură 12kW', image: image('photo-1620626011761-996317b8d101') },
    ],
    listings: [
      {
        title: 'Trusă presare fitinguri Milwaukee M12 Force Logic cu 3 bacuri M (Nouă sigilată)',
        description: 'Aparat profesional fără fir nou pentru presare fitinguri de cupru, oțel și multistrat. Pachetul conține presă hidraulică M12 HPT, 3 bacuri profil M (15, 22, 28 mm), 2 acumulatori Li-ion 2.0Ah, încărcător rapid și valiză Heavy Duty. Garanție 3 ani.',
        price: '4.900 lei',
        category: 'Unelte',
        condition: 'Scule Noi · Sigilate din fabrică',
        image: 'https://images.unsplash.com/photo-1581147036324-c1c89c2c8a9c?auto=format&fit=crop&w=1000&q=80',
      },
    ],
  },
  {
    slug: 'andrei-popescu',
    name: 'Andrei Popescu',
    accountType: 'Persoană fizică',
    plan: 'Cont gratuit',
    location: 'Brașov, Brașov',
    profession: 'Zugrav și finisor',
    avatar: image('photo-1500648767791-00dcc994a43e', 400),
    cover: image('photo-1504307651254-35680f356dfd', 1400),
    bio: 'Meșter finisor cu pasiune pentru pereți drepți și vopsele lavabile fără urme. Execut gletuire mecanizată, șlefuire cu aspirator fără praf și zugrăveli airless pentru apartamente și case noi.',
    services: ['Zugrăveli lavabile airless', 'Glet de încărcare și finisaj', 'Șlefuire profesională fără praf'],
    posts: [
      {
        title: 'Gletuire mecanizată și șlefuire fără praf la apartament 3 camere',
        body: 'Lucrez singur la pregătirea pereților pentru vopsea lavabilă mată. Am aplicat două straturi de glet polimeric cu gletiera de 80 cm și am șlefuit la bec cu girafa conectată la aspirator industrial HEPA. Suprafața este perfect plană, pregătită pentru amorsă.',
        workMode: 'solo',
        workModeLabel: 'Execuție singur (individual)',
        image: image('photo-1504307651254-35680f356dfd'),
        images: [
          'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80',
        ],
        category: 'Lucrare în curs de execuție',
      },
    ],
    gallery: [
      { title: 'Pregătire pereți și gletuire', image: image('photo-1504307651254-35680f356dfd') },
      { title: 'Finisaj lavabil alb mat', image: image('photo-1600607687939-ce8a6c25118c') },
    ],
    listings: [
      {
        title: 'Nivelă laser 3D 360 grade Milwaukee verde cu trepied (Nouă în cutie)',
        description: 'Nivelă laser cu 3 linii verzi la 360 de grade, vizibilitate excelentă până la 38 metri. Vine nouă în cutie cu acumulator M12, încărcător, suport magnetic de perete și trepied reglabil.',
        price: '1.450 lei',
        category: 'Unelte',
        condition: 'Scule Noi · Sigilate din fabrică',
        image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1000&q=80',
      },
    ],
  },
];
