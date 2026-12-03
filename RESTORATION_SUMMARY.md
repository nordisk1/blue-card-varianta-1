# Rezumat restaurare Zaharia

## Fișiere UI actualizate

- `src/components/layout/Navbar.tsx` – versiunea nouă de design; eliminate linkurile către rute Q&A/Public Profile inexistente, duplicatul Membrii și ruta mobilă greșită pentru Sindicat; condiția de acces sincronizată cu pagina Sindicat.
- `src/components/blue-card/HeroSection.tsx` – noul layout compact; reparată imaginea cardului (`/card-fizic.jpg`), eliminate linkurile către Q&A neimplementat, corectată ruta Sindicat și făcut statutul cardului dependent de profil.
- `src/pages/CodulDeOnoare.tsx` – accente aurii aplicate curat, fără inserțiile `<hr>` care stricau structura JSX; butonul continuă spre fluxul Blue Card din aplicație, nu către un URL Stripe static.
- `src/components/blue-card/Sindicat.tsx` – păstrată componenta din baza Zaharia și eliminat caracterul accidental `S` din interfață.
- Linkurile Sindicat din `MembershipPage.tsx`, `SitemapPage.tsx`, `FeedSidebars.tsx` și `AccountPlans.tsx` trimit la ruta reală `/sindicat`.
- `PhysicalBlueCardOrder.tsx` – adăugate dimensiunile imaginii pentru stabilitate vizuală.

## Plăți și bază de date

- Păstrate nemodificate `stripe-webhook`, `create-company-checkout` și `create-blue-card-checkout` din arhiva de bază.
- Păstrate migrațiile existente pentru `company_subscriptions`, `blue_card_subscriptions`, `blue_card_members` și acces Marketplace.
- Nu au fost preluate actualizările webhook defectuoase din commitul `8326b3d` (`price_id`, `user_id`, `account_type`, `member_ad_quota` etc.).
- Incluse migrațiile idempotente pentru coloanele suplimentare de profil `is_blue_card_member`, `blue_card_since`, `can_vote`, `can_answer`, `can_propose_sanctions`, `can_delegate` și `is_special_member`; nu au fost executate.

## Verificare

- Au fost verificate referințele către rutele Sindicat și eliminate referințele către `/sindicat-virtual`, `/virtual-union`, `/public-profile` și `/intreaba-un-inginer` din codul folosit.
- Fișierele TS/TSX au fost analizate sintactic cu TypeScript; nu au fost raportate erori de parsare.
- Build-ul Vite complet nu a putut fi executat în mediul de lucru deoarece dependențele npm nu au putut fi instalate (registrul npm nu a răspuns în timpul instalării). Rulează `npm install` și `npm run build` înainte de publicare.
