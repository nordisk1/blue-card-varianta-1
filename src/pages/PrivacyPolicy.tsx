import { Helmet } from 'react-helmet-async';

export default function PrivacyPolicy() {
  return (
    <main className="mx-auto max-w-4xl px-5 py-12 text-slate-800 sm:px-8">
      <Helmet>
        <title>Informare privind datele personale | Blue Card</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <h1 className="text-3xl font-bold text-slate-900">Informare privind datele personale</h1>
      <div role="status" className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
        Această informare este în curs de completare și verificare. Termenele de păstrare de mai jos sunt
        cele stabilite de operator; aplicarea lor tehnică, inclusiv în copiile de siguranță, nu este încă verificată.
      </div>
      <div className="mt-8 space-y-8 text-sm leading-7">
        <section>
          <h2 className="text-xl font-bold">Operator și contact</h2>
          <p className="mt-2">
            Lycoris ZP SRL, CUI 51559202, Strada Viitorului nr. 45, sector 2, București.
            Email: <a className="text-brand-700 underline" href="mailto:nordiskgrup@gmail.com">nordiskgrup@gmail.com</a>.
            Telefon: 0755 626 756.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-bold">Ce date sunt folosite</h2>
          <p className="mt-2">
            În funcție de serviciile alese, platforma poate folosi date de cont și contact, date de profil și
            portofoliu, postări, anunțuri, recenzii, informații de verificare profesională, informații despre
            abonamente și plăți și date tehnice necesare funcționării și securității.
          </p>
          <p className="mt-2">
            Datele sunt utilizate pentru administrarea contului, prezentarea profilului și serviciilor,
            funcționarea comunității, verificarea solicitărilor, procesarea plăților și îndeplinirea
            obligațiilor legale. Temeiurile avute în vedere sunt furnizarea serviciului solicitat, obligațiile
            legale, interesele legitime de securitate și administrare, respectiv consimțământul separat pentru
            analiza opțională. Încadrarea juridică pe fiecare scop trebuie confirmată de operator.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-bold">Profilul public</h2>
          <p className="mt-2">
            Profilul completat poate funcționa ca o carte de vizită pentru promovarea serviciilor tale pe Blue Card.
            Numele, fotografia, telefonul, localitatea, meseria, descrierea și portofoliul pot fi vizibile public
            și pot fi indexate de motoare de căutare, în funcție de starea contului. Rezultatele și copiile
            motoarelor de căutare pot persista după modificarea sau eliminarea profilului.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-bold">Abonamente și închiderea contului</h2>
          <p className="mt-2">
            Abonamentele se reînnoiesc automat lunar. Fiecare reînnoire reprezintă prelungirea raportului
            contractual pentru încă o lună. Titularul poate cere firmei oprirea reînnoirii prin
            contactul de mai sus. Ștergerea automată a contului este prevăzută după expirarea perioadei
            plătite și după oprirea reînnoirii. Funcția automată nu este încă disponibilă.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-bold">Furnizori și stocare</h2>
          <p className="mt-2">
            Serviciile utilizate includ Supabase, Vercel, Stripe și Resend. Analiza Vercel poate fi activată din
            „Preferințe”; stocarea tehnică este folosită pentru funcțiile esențiale. Regiunile, subîmputerniciții
            și eventualele transferuri internaționale trebuie verificate în configurațiile și contractele furnizorilor.
          </p>
          <p className="mt-2">
            Operatorul a declarat că datele sunt găzduite în Europa și că nu există transferuri în afara SEE.
            Această informație trebuie confirmată în configurațiile și contractele tuturor furnizorilor înainte
            de a fi considerată verificată.
          </p>
          <p className="mt-2">
            Operatorul a indicat următoarele termene: datele contului și documentele de verificare pe durata
            contului și cel mult 30 de zile după închiderea lui; copii de siguranță cel mult 30 de zile;
            facturi 5 ani. Punerea în aplicare și excepțiile legale necesită verificare.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-bold">Drepturile tale</h2>
          <p className="mt-2">
            Poți solicita accesul la date, rectificarea, ștergerea, restricționarea, portabilitatea sau te poți
            opune prelucrării, în condițiile legii. Când prelucrarea se bazează pe consimțământ, îl poți retrage
            fără a afecta prelucrarea anterioară. Poți contacta operatorul la adresa de mai sus sau depune o
            plângere la ANSPDCP. Poți trimite o cerere privind datele în orice moment, inclusiv înainte de
            expirarea abonamentului; cererea va fi analizată separat.
          </p>
        </section>
      </div>
    </main>
  );
}
