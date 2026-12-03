# Blue Card — note de deploy

## Release pregătit

Versiunea curentă include comunitatea Q&A, puncte și transferuri, reputație persistentă, roluri administrative separate, recomandări reale, SEO per rută, URL-uri publice pentru conținut și sitemap dinamic.

## Verificări înainte de producție

```bash
npm ci
npm run typecheck
npm run lint
npm run build
supabase db lint --remote
```

## Backend

Migrațiile din `supabase/migrations/` au fost aplicate proiectului Supabase legat. Nu recrea tabelele și nu resetează baza live.

Edge Functions nu sunt actualizate automat de deploy-ul Vercel. Redployează-le separat numai dacă au fost modificate:

```bash
supabase functions deploy
```

Secretele Stripe, Supabase service-role și Resend trebuie să rămână exclusiv în Supabase.

## Variabile Vercel Production

Obligatorii în frontend:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` sau varianta `VITE_SUPABASE_ANON_KEY` deja utilizată de proiect

Endpointul `/api/sitemap` folosește aceleași variabile publice și este configurat ca serverless function Vercel.

## Deploy Git

```bash
git add -A
git commit -m "Pregătește release-ul Blue Card"
git push origin main
```

## Deploy Vercel

Proiectul local este legat la proiectul Vercel `adase`, care deservește domeniul de producție `www.bluecard.ro`.

```bash
vercel pull --yes --environment=production
vercel build --prod
vercel deploy --prebuilt --prod
```

Înainte de promovare verifică:

- variabilele Production;
- domeniul `www.bluecard.ro`;
- funcțiile Supabase Stripe;
- redirecturile `/cont` și confirmarea emailului;
- sitemapul `/api/sitemap`;
- pagina `/admin-secret-dashboard`.

## Rollback

În Vercel, promovează deployment-ul anterior stabil din „Deployments”. Nu efectua rollback de migrări Supabase fără un plan separat, deoarece migrațiile noi sunt aditive și aplicația curentă depinde de ele.
