# Blue Card România

Platformă web pentru profesioniștii și firmele din construcții. Aplicația combină profile profesionale, Blue Card, comunitate, Marketplace, Revista construcțiilor, chestionare și programul de afiliere.

## Tehnologii

- React 18 și TypeScript
- Vite
- React Router
- Tailwind CSS și DaisyUI
- Supabase Auth, PostgreSQL, Storage, RLS și Edge Functions
- Stripe Checkout și webhook-uri
- Vercel Analytics

## Funcționalități

### Conturi și profile

- Înregistrare prin email și parolă
- Confirmare și recuperare de parolă
- Cont individual sau firmă
- Profil public cu meserie, portofoliu, servicii și fotografie
- Generare automată de slug
- Administrarea datelor contului și a abonamentelor

### Comunitate

- Feed cu postări, lucrări, locuri de muncă și cursuri
- Fotografii și videoclipuri
- Comentarii, aprecieri, notificări și raportare
- Pagină Q&A: `/comunitate/intrebari`
- Acceptarea unei soluții și acordarea de 50 de puncte de afiliere
- Căutare și listare de membri

### Blue Card

- Profil profesional și prezentare publică
- Card digital generat din datele utilizatorului
- Chestionar de verificare
- Referințe și documente de calificare
- Revizuire manuală
- Abonament Stripe
- Comandă de card fizic
- Sindicat Virtual

### Marketplace

- Anunțuri pentru persoane fizice și firme
- Fotografii multiple
- Acces plătit și un anunț gratuit, conform regulilor contului
- Vânzări și recenzii
- Marketplace de recompense plătite cu puncte

### Conținut și afiliere

- Revistă cu articole, reportaje, știri, tehnologie și advertoriale
- Flux de aprobare editorial în panoul de administrare, secțiunea „Revistă”: administratorul verifică, aprobă sau returnează materialele cu sugestii; autorul le poate corecta și retrimite
- Cod de afiliere, atribuire și puncte
- Chestionare profesionale
- Pagini legale și sitemap

## Rute principale

| Rută | Descriere |
| --- | --- |
| `/` | Pagina principală |
| `/cont` | Autentificare și cont |
| `/profil/:username` | Profil public |
| `/membri` | Căutare membri |
| `/feed` | Feed-ul comunității |
| `/comunitate/intrebari` | Lista întrebărilor Q&A |
| `/comunitate/intrebari/:id` | Detalii și răspunsuri |
| `/marketplace` | Marketplace |
| `/revista` | Revista construcțiilor |
| `/revista/:slug` | Articol |
| `/blue-card` | Informații și verificare Blue Card |
| `/solicita` | Abonamente |
| `/comanda-card` | Card fizic |
| `/sindicat` | Sindicat Virtual |
| `/chestionare` | Chestionare profesionale |
| `/afiliere` | Programul de afiliere |
| `/cardinals` | Calificare profesională Cardinals |
| `/exemple-profile` | Profile demonstrative |
| `/admin-secret-dashboard` | Panoul de administrare |

Configurarea SPA din `vercel.json` redirecționează toate rutele către `index.html`.

## Instalare locală

Cerințe:

- Node.js 20 sau mai nou
- npm
- Un proiect Supabase pentru funcționalitatea completă

```bash
npm install
cp .env.example .env.local
```

Completează `.env.local`:

```env
VITE_SUPABASE_URL=https://project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=publishable-key
```

Pornește aplicația:

```bash
npm run dev
```

## Comenzi

```bash
npm run dev        # server de dezvoltare Vite
npm run typecheck  # verificare TypeScript
npm run lint       # verificare ESLint
npm run build      # build de producție
npm run preview    # previzualizare locală a buildului
```

## Supabase

Structura bazei de date se află în `supabase/migrations/`.

Aplică migrațiile Supabase în ordine pentru a activa și actualiza fluxul de aprobare al revistei.

Migrațiile definesc, printre altele:

- profile, portofolii și fotografii
- abonamente, acces Marketplace și Blue Card
- feed, comentarii, aprecieri și notificări
- rapoarte și moderare
- articole și flux editorial
- puncte de afiliere și recompense
- verificare Blue Card și comenzi de card fizic
- întrebări și răspunsuri
- aplicații Cardinals
- RLS și funcții RPC securizate

### Bucket-uri Storage

- `profile-avatars` — public, maximum 2 MB
- `portfolio-photos` — public, maximum 8 MB
- `marketplace-photos` — public, maximum 8 MB
- `feed-photos` — public, maximum 25 MB
- `magazine-media` — public, maximum 50 MB
- `blue-card-verification` — privat, maximum 15 MB

Încărcările sunt restricționate în directoarele utilizatorului. Documentele de verificare pot fi citite doar de solicitant sau de administratorii compleți.

### Edge Functions

Funcțiile disponibile în `supabase/functions/` gestionează:

- checkout-ul Blue Card, al firmelor și al cardului fizic
- anularea checkout-ului pentru card fizic
- webhook-ul Stripe
- aprobarea cererilor Blue Card
- notificările de activitate
- trimiterea de emailuri
- trimiterea invitațiilor multi-canal către grupuri de utilizatori
- cererile Blue Card vechi

Secretele funcțiilor se configurează în Supabase, nu în frontend:

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_BLUE_CARD_PRICE_ID
STRIPE_BLUE_CARD_PHYSICAL_PRICE_ID
STRIPE_COMPANY_PRICE_ID
STRIPE_COMPANY_MARKETPLACE_PRICE_ID
STRIPE_UNIONIST_PRICE_ID
RESEND_API_KEY
MEETING_INVITATION_FROM
SMS_WEBHOOK_URL
SMS_WEBHOOK_TOKEN
SITE_URL
```

Pentru SMS, `SMS_WEBHOOK_URL` trebuie să accepte `POST` JSON cu forma
`{"to":"+407...","message":"..."}`. Tokenul este opțional și se transmite ca
`Authorization: Bearer ...`; astfel pot fi conectate Twilio, SMSLink, Sinch sau
un gateway intern fără a expune secretele în frontend.

Pentru folosirea proiectului legat:

```bash
supabase migration list --remote
supabase db lint --remote
supabase db push --remote
supabase functions deploy
```

Înaintea unui push verifică discrepanțele dintre istoria locală și cea remote. Nu utiliza `--include-all`, `migration repair` sau resetări fără un audit prealabil.

## Securitate

- RLS este activ pentru tabelele aplicației.
- Utilizatorii pot modifica doar propriile profile și conținut.
- Campurile de abonament și roluri sunt protejate prin trigger-e și funcții server-side.
- Operațiunile sensibile folosesc Edge Functions sau RPC-uri cu `SECURITY DEFINER`.
- Cheia Supabase service-role și secretele Stripe nu trebuie publicate în variabile `VITE_*`.
- Activează „Leaked Password Protection” în Supabase Dashboard → Authentication → Password Security.

## Deploy

### Vercel

Configurează în Vercel:

```env
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

Comanda de build este:

```bash
npm run build
```

Directorul de output este `dist`.

### Supabase

Frontend-ul Vercel și backend-ul Supabase se deployează separat. Publicarea frontend-ului nu redeployează automat migrațiile sau Edge Functions.

## Structura principală

```text
src/
  components/     componente pe module: cont, feed, marketplace, admin etc.
  data/           date statice și conținut demonstrativ
  lib/            clienți Supabase, operații și hook-uri
  pages/          pagini principale
  types/          tipurile TypeScript
public/           imagini, manifest, sitemap și service worker
supabase/
  functions/      Supabase Edge Functions
  migrations/     schema PostgreSQL și politicile RLS
```

## Note

- Nu comite fișiere `.env.local` sau secrete.
- Nu păstra cheia service-role în codul frontend.
- După modificări de schemă rulează `npm run typecheck` și `supabase db lint --remote`.
- După actualizarea rutelor, verifică și `sitemap.xml`.
