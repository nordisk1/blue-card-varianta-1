# Zaharia – note pentru deploy

## Ce conține această versiune

- Baza este arhiva Zaharia salvată cu patru zile înainte.
- Au fost păstrate funcțiile Stripe/Supabase și migrațiile de bază din acea arhivă.
- Au fost preluate modificări de interfață pentru pagina principală, Navbar și Codul de Onoare; linkurile către Sindicat au fost aliniate la ruta existentă `/sindicat`.
- A fost păstrată componenta Sindicat și schema SQL existentă. Nu s-au șters și nu s-au recreat tabele.
- Au fost excluse modificările defectuoase din webhook-ul Stripe din commitul `8326b3d`.
- Linkurile Q&A au fost omise: fișierul de pagină primit depinde de `src/lib/community-qa`, care nu a fost furnizat, și de tabele care nu există în migrațiile proiectului. Nu s-a inventat o schemă nouă.

## Variabile Vercel

În Vercel → Project → Settings → Environment Variables, configurează valorile reale:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Nu introduce `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY` sau `STRIPE_WEBHOOK_SECRET` în frontend/Vercel. Aceste secrete aparțin funcțiilor Supabase.

## Deploy frontend

1. Dezarhivează proiectul.
2. În directorul proiectului rulează `npm install` și apoi `npm run build`.
3. Publică sursele în repository-ul conectat la Vercel sau rulează `vercel --prod` din directorul proiectului.

## Important despre plăți

Vercel publică frontend-ul. Funcțiile `create-company-checkout`, `create-blue-card-checkout` și `stripe-webhook` rulează în Supabase și nu sunt actualizate de un deploy Vercel.

Dacă funcțiile Stripe din proiectul Supabase au fost înlocuite cu variantele din commitul defect, redeployează versiunile din `supabase/functions/` folosind Supabase CLI, după ce verifici că secretele Stripe și Supabase sunt deja configurate. Nu rula migrațiile SQL din nou și nu șterge tabelele existente.
