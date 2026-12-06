import { Helmet } from 'react-helmet-async';
import { PRIVACY_POLICY_VERSION } from '@/components/legal/PrivacyAgreement';

export default function PrivacyPolicy() {
  return (
    <main className="mx-auto max-w-4xl px-5 py-12 text-slate-800 sm:px-8">
      <Helmet>
        <title>Informare privind prelucrarea datelor | Blue Card</title>
        <meta
          name="description"
          content="Informare despre datele personale folosite de platforma Blue Card, scopuri, temeiuri, păstrare și drepturile persoanelor vizate."
        />
      </Helmet>
      <h1 className="text-3xl font-bold text-slate-900">
        Informare privind prelucrarea datelor cu caracter personal
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        Versiunea {PRIVACY_POLICY_VERSION} · Ultima actualizare: 5 decembrie 2026
      </p>

      <div className="mt-8 space-y-8 text-sm leading-7">
        <section>
          <h2 className="text-xl font-bold">1. Operatorul și contactul</h2>
          <p className="mt-2">
            Operatorul datelor este Lycoris ZP SRL, CUI 51559202, cu sediul în Strada
            Viitorului nr. 45, sector 2, București. Pentru întrebări sau cereri privind
            datele personale: <a className="text-brand-700 underline" href="mailto:nordiskgrup@gmail.com">nordiskgrup@gmail.com</a>,
            telefon 0755 626 756. Nu este desemnat un responsabil cu protecția datelor
            pentru această platformă.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold">2. Datele prelucrate și sursa lor</h2>
          <p className="mt-2">
            În funcție de funcțiile folosite, prelucrăm: date de cont și contact
            (nume, adresă de email, telefon); date de profil (categorie de cont,
            localitate, județ, vârstă, meserie, descriere, servicii și site); fotografii,
            portofoliu și documente furnizate pentru verificare profesională; postări,
            anunțuri, întrebări, răspunsuri și recenzii; informații despre abonamente,
            plăți și facturare; precum și date tehnice și preferințe necesare funcționării,
            securității și setărilor platformei.
          </p>
          <p className="mt-2">
            Datele sunt primite în principal direct de la tine, prin cont și prin
            activitatea ta în platformă. Pentru plăți și livrarea mesajelor primim de la
            furnizori confirmări și identificatori tehnici, nu datele complete ale
            cardului introduse în pagina de plată.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold">3. Scopuri și temeiuri legale</h2>
          <ul className="mt-2 list-disc space-y-2 pl-6">
            <li>
              Crearea și administrarea contului, autentificarea, funcțiile comunității
              și răspunsul la solicitări — necesare pentru furnizarea serviciului
              contractat (art. 6 alin. (1) lit. b GDPR).
            </li>
            <li>
              Crearea profilului profesional public și prezentarea serviciilor tale
              pe Blue Card — la solicitarea ta, ca parte a serviciului de profil
              profesional. Numele, fotografia, meseria, localitatea, numărul de telefon,
              descrierea și portofoliul pot deveni publice, în funcție de ce completezi.
              Acest mandat de publicare este separat de analiza opțională.
            </li>
            <li>
              Informarea și contactarea privind serviciile oferite de tine și
              activitățile comunității Blue Card, telefonic, prin email sau SMS,
              pe baza acordului express bifat separat.
            </li>
            <li>
              Verificarea solicitărilor Blue Card, administrarea recenziilor și
              prevenirea abuzurilor — furnizarea serviciului solicitat și interesul
              legitim de a menține siguranța și integritatea platformei
              (art. 6 alin. (1) lit. b și f GDPR).
            </li>
            <li>
              Încasări, abonamente, evidențe contabile și răspuns la obligații legale —
              executarea contractului și îndeplinirea obligațiilor legale
              (art. 6 alin. (1) lit. b și c GDPR).
            </li>
            <li>
              Securitate, prevenirea fraudei și funcționarea tehnică — interesul
              legitim al operatorului și al utilizatorilor de a proteja serviciul
              (art. 6 alin. (1) lit. f GDPR).
            </li>
            <li>
              Analiză opțională prin Vercel Analytics și Google Tag Manager — numai după activarea ei în
              „Preferințe”, pe baza consimțământului tău (art. 6 alin. (1) lit. a GDPR).
              Îți poți schimba opțiunea ulterior din același meniu.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold">4. Profilul public și destinatarii</h2>
          <p className="mt-2">
            Profilurile, anunțurile și conținutul pe care alegi să le publici pot fi
            accesate de vizitatorii platformei și pot apărea în motoare de căutare.
            Motoarele de căutare și alte persoane pot păstra copii sau rezultate după
            modificarea ori ștergerea conținutului din Blue Card; eliminarea acestora
            din servicii terțe trebuie cerută și acelor servicii.
          </p>
          <p className="mt-2">
            Pentru operarea platformei folosim Supabase (autentificare, bază de date și
            fișiere), Vercel (găzduire și, numai cu opțiune activată, analiză), Stripe
            (plăți și abonamente), Resend (mesaje electronice) și furnizorii gateway
            configurați pentru SMS. Personalul autorizat al operatorului poate accesa
            datele numai pentru administrarea serviciilor, verificări și asistență.
          </p>
          <p className="mt-2">
            Operatorul declară că datele sunt găzduite în Europa și că nu sunt
            transferate în afara Spațiului Economic European. Utilizarea furnizorilor
            depinde de configurațiile și contractele lor; dacă acestea se schimbă,
            operatorul va actualiza informarea și va aplica garanțiile cerute de GDPR
            pentru orice transfer internațional.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold">5. Păstrarea datelor</h2>
          <ul className="mt-2 list-disc space-y-2 pl-6">
            <li>
              Datele contului, profilului și documentele de verificare: pe durata
              contului și cel mult 30 de zile după închiderea/ștergerea acestuia.
            </li>
            <li>
              Copiile de siguranță: cel mult 30 de zile, după care sunt suprascrise
              potrivit ciclului de backup.
            </li>
            <li>
              Facturile și evidențele financiar-contabile: 5 ani, conform termenului
              indicat de operator și obligațiilor aplicabile. Aceste documente nu sunt
              eliminate odată cu profilul dacă păstrarea lor este obligatorie.
            </li>
            <li>
              Preferințele opționale de analiză rămân salvate în browser până când le
              schimbi sau ștergi stocarea locală.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold">6. Abonamente și ștergerea contului</h2>
          <p className="mt-2">
            Abonamentele se reînnoiesc automat lunar, iar fiecare reînnoire prelungește
            contractul pentru încă o lună. Titularul poate opri reînnoirea solicitând
            acest lucru operatorului la datele de contact de mai sus. Butonul „Șterge
            contul” din profil permite ștergerea după oprirea reînnoirii și expirarea
            perioadei deja plătite. Cererile privind drepturile GDPR pot fi trimise
            operatorului oricând și sunt analizate separat de durata abonamentului.
          </p>
          <p className="mt-2">
            La ștergere, profilul și fișierele asociate sunt eliminate din serviciile
            active, cu excepția datelor care trebuie păstrate prin lege. Unele articole
            publicate pot fi anonimizate, nu șterse, pentru păstrarea publicației.
            Copiile de siguranță pot rămâne până la 30 de zile, iar informațiile
            obligatorii de facturare până la 5 ani.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold">7. Drepturile tale</h2>
          <p className="mt-2">
            În condițiile prevăzute de GDPR, poți solicita accesul la date, rectificarea,
            ștergerea, restricționarea prelucrării, portabilitatea sau te poți opune
            prelucrării întemeiate pe interes legitim. Dacă o prelucrare se bazează pe
            consimțământ, îl poți retrage pentru viitor; retragerea nu afectează
            prelucrarea realizată anterior și nici prelucrările cu alt temei legal.
          </p>
          <p className="mt-2">
            Trimite cererea la{' '}
            <a className="text-brand-700 underline" href="mailto:nordiskgrup@gmail.com">nordiskgrup@gmail.com</a>.
            Răspundem, de regulă, în cel mult o lună; termenul poate fi prelungit cu
            până la două luni în cazurile complexe, cu informarea ta. Ai și dreptul să
            depui o plângere la Autoritatea Națională de Supraveghere a Prelucrării
            Datelor cu Caracter Personal (ANSPDCP),{' '}
            <a className="text-brand-700 underline" href="https://www.dataprotection.ro/" target="_blank" rel="noreferrer">
              www.dataprotection.ro
            </a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold">8. Decizii automate și actualizări</h2>
          <p className="mt-2">
            Verificările Blue Card pot implica evaluare umană și interacțiuni ale
            comunității. Platforma nu ia decizii cu efect juridic sau efect similar
            semnificativ exclusiv prin prelucrare automată. Dacă această practică se
            schimbă, informarea va fi actualizată înainte de aplicare.
          </p>
          <p className="mt-2">
            Versiunea și data de actualizare sunt afișate la începutul paginii.
            Modificările importante ale informării vor fi comunicate utilizatorilor
            prin platformă și, atunci când este necesar, li se va solicita o nouă
            confirmare.
          </p>
        </section>
      </div>
    </main>
  );
}
