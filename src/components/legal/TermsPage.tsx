import type { ReactNode } from 'react';
import { ArrowLeft, FileText } from 'lucide-react';
import BrandLogo from '@/components/layout/BrandLogo';

interface TermsSection {
  title: string;
  content: ReactNode;
}

const sections: TermsSection[] = [
  {
    title: '1. Operatorul platformei',
    content: (
      <p>
        Platforma Blue Card este operată de Firma Lycoris ZP. Ne poți contacta telefonic la 0755 626 756 sau prin
        email la nordiskgrup@gmail.com.
      </p>
    ),
  },
  {
    title: '2. Taxe lunare',
    content: (
      <ul>
        <li>100 lei pe lună pentru abonamentul Blue Card, disponibil oricărui tip de cont după aprobarea verificării persoanei profesioniste.</li>
        <li>150 lei pe lună pentru planul combinat Blue Card, Marketplace (maximum 20 de anunțuri distincte pe ciclu de facturare) și Sindicatul Virtual.</li>
        <li>
          5 lei pe lună pentru contul de firmă/furnizor, cu funcționalități de bază similare contului gratuit.
          Profilul de firmă devine activ și public după confirmarea primei plăți prin Stripe.
        </li>
        <li>
          20 lei pe lună pentru accesul de publicare în Marketplace, disponibil tuturor conturilor active și separat
          de abonamentul de bază al firmei. Abonamentul permite publicarea a maximum 20 de anunțuri distincte în
          fiecare perioadă de facturare Stripe, cât timp abonamentul este activ.
        </li>
        <li>Planul gratuit pentru conturile de persoană fizică rămâne disponibil.</li>
      </ul>
    ),
  },
  {
    title: '3. Plata și activarea Blue Card',
    content: (
      <>
        <p>
          Blue Card poate fi solicitat de orice tip de cont pentru un profesionist major din domeniul construcțiilor
          și costă 100 lei pe lună, cu plată recurentă procesată de Stripe. Solicitarea se poate completa fără un cont
          preexistent; în acest caz, la trimiterea formularului se creează un profil de persoană fizică folosind
          emailul și parola aleasă de solicitant. Utilizatorii existenți păstrează tipul și profilul de cont curent.
          Emailul poate necesita confirmare înainte de continuarea solicitării.
        </p>
        <p>
          Înainte de plata abonamentului, solicitantul susține o evaluare reală de cunoștințe pentru meseria
          declarată, cu 10 întrebări DA/NU, și trebuie să răspundă corect la minimum 7. Sunt solicitate datele a cel
          puțin doi foști clienți sau colaboratori (nume, telefon și relație profesională), diploma de calificare și
          trei lucrări efectuate,
          fiecare cu adresa și două fotografii. Dacă solicitantul nu deține diplomă, va furniza încă două referințe
          telefonice, în total patru.
        </p>
        <p>
          După evaluare, un operator uman verifică manual documentele, adresele și dovezile celor trei lucrări și
          contactează telefonic cel puțin două referințe. Operatorul poate solicita clarificări sau dovezi suplimentare
          și decide dacă solicitarea este aprobată. Promovarea testului și trimiterea documentelor nu garantează
          aprobarea și nu deblochează automat plata. Solicitantul este de acord ca datele de contact furnizate pentru
          referințe să fie folosite în acest scop.
        </p>
        <p>
          Verificarea lucrărilor se bazează pe materialele și informațiile trimise și pe verificările operatorului;
          fluxul nu include o probă practică desfășurată pe șantier. Aprobarea Blue Card confirmă finalizarea
          verificării descrise în acești termeni, nu garantează calitatea viitoare a lucrărilor, conduita titularului,
          lipsa riscurilor sau rezultatul unei colaborări.
        </p>
        <p>
          Diploma, adresele lucrărilor și fotografiile de verificare sunt stocate privat și accesibile numai
          solicitantului și administratorilor autorizați. Eligibilitatea de plată este disponibilă numai după aprobarea
          manuală a verificării.
        </p>
        <p>
          În cazul unui cont existent, solicitarea Blue Card este asociată persoanei verificate fără a schimba tipul
          contului sau datele profilului de firmă. Accesul Blue Card se activează numai după confirmarea plății de
          către webhook-ul Stripe. Revenirea din pagina Stripe nu
          constituie singură confirmarea plății.
        </p>
        <p>
          Abonamentul este recurent până la anulare. La anulare sau neplată, accesul Blue Card este dezactivat.
          Anunțurile Marketplace publicate cu abonament nu mai sunt afișate când abonamentul Marketplace sau planul
          Sindicat este inactiv. Primul anunț gratuit rămâne vizibil cât
          timp profilul este activ. Profilul de bază poate rămâne disponibil conform regulilor contului gratuit.
        </p>
        <p>
          Deținătorul unui Blue Card activ poate solicita un card fizic pentru 80 lei, cu plată unică. În cazul
          pierderii, titularul declară pierderea și poate solicita un card de înlocuire la același preț. Plata este
          procesată prin Stripe, iar datele de livrare sunt folosite pentru expedierea comenzii.
        </p>
      </>
    ),
  },
  {
    title: '4. Plata și activarea contului firmei',
    content: (
      <>
        <p>
          Abonamentul firmei este recurent, în valoare de 5 lei pe lună, și este procesat în siguranță de Stripe.
          Prin confirmarea plății, autorizezi debitarea recurentă până la anularea abonamentului.
        </p>
        <p>
          Contul firmei rămâne în așteptare și profilul nu este public până când Stripe confirmă plata. Starea
          contului este actualizată pe baza notificărilor server-to-server Stripe, nu doar prin revenirea din pagina
          de plată.
        </p>
        <p>
          Dacă plata recurentă eșuează sau abonamentul este anulat/expiră, accesul public al contului poate fi
          suspendat până la remedierea plății sau reactivarea abonamentului. Poți contacta operatorul pentru
          asistență sau anulare.
        </p>
        <p>
          Abonamentul recurent de 5 lei/lună menține activ contul de firmă. Accesul Marketplace de 20 lei/lună este
          un abonament separat, astfel că firma plătește ambele tarife dacă dorește și publicare Marketplace.
          Planul Sindicat de 150 lei/lună include Blue Card, Marketplace și beneficiile Sindicatului, precum și
          menținerea activă a unui cont de firmă. După confirmarea lui, abonamentele separate de 5, 20 și 100 lei
          existente sunt anulate pentru a evita taxarea dublă a beneficiilor incluse.
        </p>
      </>
    ),
  },
  {
    title: '5. Reguli pentru Marketplace',
    content: (
      <>
        <p>
          Marketplace poate fi consultat public. Orice profil activ poate publica un singur anunț gratuit pe durata
          existenței contului. Ștergerea anunțului nu restabilește această posibilitate. Publicarea altor anunțuri
          necesită abonamentul Marketplace de 20 lei/lună, disponibil tuturor conturilor active, care permite până la
          20 de anunțuri distincte în fiecare perioadă de facturare Stripe. Ștergerea unui anunț publicat cu abonament
          nu restabilește cota consumată în perioada curentă. Fiecare anunț trebuie
          să conțină o descriere, un preț și exact trei fotografii. Abonamentul permite publicarea, dar nu acordă
          automat dreptul de a înregistra o vânzare prin platformă.
        </p>
        <p>
          Pentru înregistrarea unei vânzări prin platformă, atât vânzătorul, cât și cumpărătorul trebuie să aibă
          profil de persoană fizică, iar vânzătorul trebuie să aibă Blue Card activ. Dacă abonamentul Marketplace
          expiră, anunțurile publicate cu abonament nu mai sunt afișate și pot redeveni vizibile după reactivarea
          accesului. Primul anunț gratuit rămâne vizibil cât timp profilul este activ.
        </p>
        <p>
          Anunțurile firmelor sunt de prezentare și nu permit înregistrarea unei vânzări prin platformă. Anunțurile
          publicate în baza abonamentului rămân vizibile cât timp accesul Marketplace este activ; la încetarea sau
          neplata abonamentului, acestea sunt ascunse până la reactivare.
        </p>
      </>
    ),
  },
  {
    title: '6. Postările gratuite în feed',
    content: (
      <>
        <p>
          Orice utilizator cu un profil activ poate publica gratuit postări în feed-ul comunității. Postarea poate
          include text, fotografii și videoclipuri MP4 sau WebM de maximum 60 de secunde și 25 MB fiecare; sunt
          acceptate cel mult șase fișiere media într-o postare.
        </p>
        <p>
          Conținutul trebuie să respecte legea și regulile platformei. Nu publica date personale, adrese private,
          imagini ori videoclipuri fără drepturile și acordurile necesare. Operatorii pot elimina sau restricționa
          conținutul raportat ori neconform.
        </p>
      </>
    ),
  },
  {
    title: '7. Accesul la dashboard și reprezentarea locală',
    content: (
      <>
        <p>
          Membrii cu abonamentul Sindicatului Virtual activ pot solicita acces la un dashboard dedicat și, la cerere,
          drepturi de reprezentare locală în cadrul comunității Blue Card.
        </p>
        <p>
          Administrarea acestor drepturi este supusă aprobării administratorului platformei, iar accesul poate fi
          revocat în cazul nerespectării regulilor comunității sau al neplății abonamentului.
        </p>
      </>
    ),
  },
  {
    title: '8. Beneficii și permisiuni suplimentare',
    content: (
      <>
        <p>
          Planul Blue Card oferă prioritate în feed pentru postările membrilor și acces la Marketplace, iar planul
          combinat cu Sindicatul Virtual include beneficiile Blue Card plus reprezentare locală și acces la dashboard.
        </p>
        <p>
          Accesul la funcțiile suplimentare se activează numai după confirmarea plății și respectarea condițiilor
          de eligibilitate descrise în documentele platformei.
        </p>
      </>
    ),
  },
  {
    title: '9. Modificarea și anularea planurilor',
    content: (
      <>
        <p>Poți modifica sau anula planurile active prin intermediul contului tău sau prin solicitarea de asistență.</p>
        <p>La anulare, accesul la funcțiile plătite se suspendă la expirarea perioadei curente, conform policyi de facturare Stripe.</p>
      </>
    ),
  },
  {
    title: '10. Lucrări, fotografii și conținut publicat',
    content: (
      <>
        <p>
          Utilizatorii autentificați pot adăuga lucrări efectuate în portofoliul profilului. La publicare,
          lucrarea și fotografiile atașate sunt afișate automat în profilul public și în feed-ul general Blue Card,
          la categoria „Lucrări efectuate”. Editarea sau ștergerea lucrării actualizează și postarea asociată din
          feed.
        </p>
        <p>
          O lucrare poate include între 3 și 6 fotografii, în formatele JPG, PNG, WebP sau GIF, de maximum 8 MB
          fiecare. Aceste limite tehnice pot fi actualizate; regulile curente sunt afișate în formularul de
          publicare.
        </p>
        <p>
          Ești responsabil pentru conținutul pe care îl publici și confirmi că ai dreptul să folosești textul,
          fotografiile și celelalte materiale încărcate. Nu publica materiale care încalcă drepturile altor
          persoane, informații confidențiale sau date personale fără temei și acordurile necesare.
        </p>
        <p>
          Prin publicare, ne acorzi permisiunea neexclusivă de a stoca, afișa și distribui materialele în cadrul
          funcțiilor Blue Card, inclusiv în profilul public și în feed. Rămâi titularul drepturilor asupra
          materialelor tale. Poți elimina o lucrare din portofoliu; postarea asociată va fi eliminată din feed.
        </p>
        <p>
          Blue Card poate restricționa sau elimina conținutul care încalcă acești termeni ori legislația aplicabilă.
        </p>
      </>
    ),
  },
  {
    title: '11. Închiderea contului',
    content: <p>Îți poți închide contul oricând, cu un singur click.</p>,
  },
  {
    title: '12. Cookie-uri, stocare locală și shortcut pe telefon',
    content: (
      <>
        <p>
          Pagina „Chestionare” poate fi folosită fără cont. Pentru a păstra pe același browser și dispozitiv
          chestionarele promovate, pagina salvează în stocarea locală a browserului identificatorii testelor promovate
          și scorurile aferente. Aceste date nu sunt trimise către server de funcția chestionarelor și nu folosim
          adresa IP pentru a identifica persoana sau a sincroniza progresul. Ștergerea datelor site-ului, schimbarea
          browserului ori a dispozitivului poate elimina progresul; acesta nu este sincronizat între dispozitive.
        </p>
        <p>
          Chestionarele, răspunsurile, punctajele și stelele afișate sunt materiale educative și de autoevaluare.
          Nu reprezintă instructaj oficial, calificare profesională, autorizare, verificare Blue Card sau garanție a
          competenței de a executa o lucrare. Informațiile nu înlocuiesc evaluarea riscurilor, instrucțiunile
          producătorilor, legislația aplicabilă ori procedurile specifice șantierului. Utilizatorul trebuie să
          oprească lucrul și să consulte persoanele competente atunci când situația concretă o cere.
        </p>
        <p>
          La prima accesare, poți alege dacă accepți analiza opțională a utilizării site-ului. Componenta Vercel
          Analytics este încărcată numai după acordul exprimat prin bifarea opțiunii dedicate. Preferința poate fi
          modificată oricând din butonul „Preferințe” afișat pe site.
        </p>
        <p>
          Stocarea tehnică necesară funcționării platformei și autentificării poate fi folosită fără activarea
          analizei opționale. Respingerea analizei nu dezactivează funcțiile esențiale ale site-ului.
        </p>
        <p>
          Poți solicita adăugarea unui shortcut Blue Card pe ecranul principal al telefonului. Pe dispozitivele și
          browserele compatibile se afișează opțiunea de instalare; pe iPhone, instrucțiunile explică adăugarea din
          meniul Partajare al Safari. Shortcut-ul deschide site-ul Blue Card și poate fi eliminat ulterior din
          ecranul principal al dispozitivului.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5 sm:px-8">
          <BrandLogo className="text-slate-900" />
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Înapoi la site
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-12">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50">
            <FileText className="h-6 w-6 text-brand-700" />
          </div>
          <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-brand-700">Documente legale</p>
          <h1 className="mt-2 text-2xl font-bold leading-[1.2] text-slate-900 sm:text-3xl">Termeni și condiții</h1>
          <p className="mt-3 text-sm text-slate-500">Ultima actualizare: 9 noiembrie 2026</p>
          <p className="mt-6 text-sm leading-relaxed text-slate-600 sm:text-base">
            Prezentele termeni și condiții reglementează utilizarea platformei Blue Card. Prin crearea unui cont sau
            prin trimiterea unei cereri, confirmi că i-ai citit și că îi accepți.
          </p>
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
            <strong>Avertisment:</strong> Blue Card și Sindicatul Virtual sunt servicii
            digitale private, virtuale și neoficiale. Nu sunt instituții de stat,
            organizații sindicale recunoscute legal, calificări ori autorizații
            profesionale.
          </div>

          <div className="mt-8 space-y-8 sm:mt-10 sm:space-y-10">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-lg font-bold text-slate-900">{section.title}</h2>
                <div className="mt-3 space-y-3 text-base leading-relaxed text-slate-600 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-2">
                  {section.content}
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
