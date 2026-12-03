# Blue Card România - Social & Professional Network

Aplicație web premium pentru comunitatea meseriașilor și firmelor din construcții. Include identitate digitală (Blue Card), Marketplace, Feed Social și sistem de verificare profesională.

## 🎨 Design și UI (Actualizări Recente)

Interfața a fost restilizată pentru a adopta un aspect "Social Dashboard" (inspirat de Facebook) combinat cu elemente de branding premium:
- **Hero Section:** Card de identitate digitală reactiv cu efect de reflexie metalică (shine) și înclinare 3D la hover.
- **Tipografie:** Utilizarea consecventă a fontului **Times New Roman** (serif) cu greutate mică (`font-light`) pentru un aspect editorial elegant.
- **Paletă Culori:** Fundal social `#F0F2F5`, Albastru Facebook `#1877F2`, accente de galben metalic și indigo.
- **Community Spotlight:** Carduri interactive cu indicatori de activitate "Live" (puls verzi) și iconițe colorate pe categorii.

## 🛠 Erori Întâmpinate și Rezolvări

### 1. Eroare MIME Type ("text/html")
- **Cauză:** Vite nu a putut compila un fișier `.tsx` din cauza unei erori de sintaxă sau a cache-ului corupt, servind `index.html` în loc de JS.
- **Soluție:** Ștergerea folderului `node_modules/.vite`, verificarea importurilor și restartarea serverului.

### 2. Integrare Incompletă Community Spotlight
- **Cauză:** Categoria `community` era definită în tipuri, dar nu era extrasă din Supabase în `useEffect`.
- **Soluție:** Actualizarea `Promise.all` pentru a include `fetchFeedPosts('community', 1)` și maparea datelor vânzătorului în Marketplace.

## ⚠️ Erori Rămase și Verificări Necesare

1. **RLS Policies (Supabase):** Trebuie verificat dacă tabelul `posts` permite `SELECT` public pentru categoria `community`.
2. **Rute Orfane:** Butoanele `/chestionare`, `/afiliere` și `/solicita` din Hero Section necesită confirmarea existenței paginilor în `src/pages/`.
3. **QR Code Dinamic:** QR-ul de pe cardul Blue Card din Hero trebuie legat de URL-ul real al profilului (`bluecard.ro/slug`).

## 📋 To-Do List (Ce mai trebuie făcut)

### Prioritate Ridicată (Funcționalitate)
- [ ] **SQL Migration:** Crearea tabelului `posts` în Supabase (dacă nu a fost făcută) pentru a susține feed-ul social.
- [ ] **Feed Implementation:** Finalizarea paginii `Revista.tsx` pentru a permite postarea de conținut (text + media).
- [ ] **Sistem Chestionare:** Integrarea `localStorage` pentru salvarea progresului la testele de protecția muncii.
- [ ] **Dashboard Afiliere:** Implementarea logicii de generare a link-urilor de recomandare.

### UI & UX
- [ ] **Dark Mode:** Ajustarea contrastului pentru cardul metalic în tema întunecată.
- [ ] **Responsive Check:** Verificarea scalării cardului Blue Card pe dispozitive foarte mici (lățime < 360px).
- [ ] **Media Upload:** Validarea fișierelor video (max 60s / 25MB) înainte de upload în feed.

### Backend & Stripe
- [ ] **Stripe IDs:** Înlocuirea placeholder-elor pentru `STRIPE_BLUE_CARD_PRICE_ID` și `STRIPE_UNIONIST_PRICE_ID` cu ID-urile reale.
- [ ] **Webhook Security:** Verificarea semnăturii Stripe în funcția edge `stripe-webhook`.

## 🚀 Instalare și Pornire

1. **Dependențe:** `npm install`
2. **Environment:** Configurează `VITE_SUPABASE_URL` și `VITE_SUPABASE_PUBLISHABLE_KEY` în `.env`.
3. **Dev Mode:** `npm run dev`
4. **Build:** `npm run build` (Verifică erorile TypeScript înainte de deploy).

---
*Documentație actualizată la data de: 17 Noiembrie 2024*