import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Hammer, HeartHandshake, Mail, ShieldCheck, Sparkles } from 'lucide-react';

const contactSubjects = [
  'Colaborare',
  'Vreau să fac parte din echipă',
  'Am nevoie de o echipă pentru proiect',
  'Sunt meșter și vreau să mă alătur comunității',
  'Întrebare sau alt subiect',
];

const values = [
  {
    icon: Hammer,
    title: 'Meserie făcută cu grijă',
    text: 'Învățarea nu se termină după primul proiect. Ne dorim să împărtășim experiența, să ascultăm și să ridicăm standardul lucrării, pas cu pas.',
  },
  {
    icon: ShieldCheck,
    title: 'Corectitudine de ambele părți',
    text: 'O relație bună în construcții se bazează pe înțelegeri clare, respectarea promisiunilor și comunicare sinceră între client și echipă.',
  },
  {
    icon: HeartHandshake,
    title: 'Respect pentru oameni',
    text: 'Respectul pentru client merge împreună cu respectul pentru muncitor: timpul, priceperea și munca fiecăruia au valoare.',
  },
];

const projectImages = [
  {
    src: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
    alt: 'Casă modernă terminată, cu fațadă și curte amenajată',
    label: 'Case gândite să dureze',
  },
  {
    src: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
    alt: 'Vilă modernă înconjurată de vegetație',
    label: 'Detalii făcute cu grijă',
  },
  {
    src: 'https://images.unsplash.com/photo-1541976590-713941681591?auto=format&fit=crop&w=1200&q=85',
    alt: 'Clădire rezidențială aflată în construcție, cu structură vizibilă',
    label: 'Proiecte în lucru',
  },
];

export default function AboutPage() {
  const [formError, setFormError] = useState('');

  const handleContactSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get('name') ?? '').trim();
    const email = String(formData.get('email') ?? '').trim();
    const subject = String(formData.get('subject') ?? '').trim();
    const message = String(formData.get('message') ?? '').trim();

    if (!name || !email || !subject || !message) {
      setFormError('Completează toate câmpurile înainte de a continua.');
      return;
    }

    setFormError('');
    const body = `Nume: ${name}\nEmail: ${email}\n\n${message}`;
    window.location.href = `mailto:nordiskgrup@gmail.com?subject=${encodeURIComponent(`[Blue Card] ${subject}`)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 antialiased">
      <main>
        <section className="relative isolate flex min-h-[72svh] items-end overflow-hidden bg-slate-950 pt-24">
          <img
            src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=2000&q=85"
            alt="Meseriași lucrând împreună pe un șantier"
            className="absolute inset-0 -z-10 h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/90 via-slate-900/65 to-slate-900/20" />
          <div className="mx-auto w-full max-w-6xl px-5 pb-16 pt-20 sm:px-8 sm:pb-24">
            <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-white/85 hover:text-white">
              <ArrowLeft className="h-4 w-4" />
              Înapoi acasă
            </a>
            <p className="mt-10 inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-400/10 px-4 py-1.5 text-sm font-semibold text-gold-300">
              <Sparkles className="h-4 w-4" />
              Despre Blue Card
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
              Vrem să readucem respectul în construcții.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-200">
              Pentru meserie. Pentru client. Pentru omul care muncește. Blue Card s-a născut din dorința de a apropia
              oamenii care cred că lucrurile bine făcute încă au valoare.
            </p>
            <p className="mt-4 max-w-2xl rounded-xl border border-white/15 bg-slate-950/35 px-4 py-3 text-sm leading-relaxed text-slate-200 backdrop-blur-sm">
              Blue Card și Sindicatul Virtual sunt servicii digitale private și
              neoficiale. Nu reprezintă o instituție publică, un sindicat legal sau o
              autorizație profesională.
            </p>
            <a
              href="#poveste"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-gold-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-gold-400"
            >
              Citește povestea
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>

        <section id="poveste" className="scroll-mt-24 bg-white px-5 py-20 sm:px-8">
          <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-700">Povestea noastră</p>
              <h2 className="mt-3 text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
                A început cu o echipă mică și o întrebare simplă.
              </h2>
            </div>
            <div className="space-y-5 text-base leading-relaxed text-slate-600">
              <p>
                La început au fost câțiva meseriași care se cunoșteau de pe șantiere: oameni cu mâinile în lucru,
                curioși să învețe unii de la alții și convinși că o lucrare bună începe cu o discuție cinstită.
                Au văzut și partea grea a meseriei: promisiuni nerespectate, lucrări făcute în grabă, materiale de
                calitate îndoielnică și clienți care nu știau cui să-i ceară ajutorul.
              </p>
              <p>
                Au văzut „țepe” care lasă oamenii fără bani și fără lucrarea promisă, dar și „buleli” ascunse sub
                finisaje frumoase, care apar abia după ce echipa a plecat. Iar când materialul nepotrivit este ales
                doar ca să iasă mai ieftin, nota de plată ajunge deseori la client și la următorul meseriaș chemat
                să repare.
              </p>
              <p>
                Povestea aceasta ne-a făcut să punem o întrebare: cum putem face mai ușor de găsit oamenii serioși,
                informațiile utile și exemplele de lucru? Așa a prins contur Blue Card — ca un loc de întâlnire și
                învățare, în care experiența, verificarea și recomandările pot construi încredere în timp.
              </p>
              <p>
                Nu credem că o platformă poate elimina toate problemele și nu promitem perfecțiune. Credem însă în
                pași concreți: să învățăm continuu, să alegem materiale potrivite, să explicăm clar ce se poate face,
                să ne asumăm greșelile și să tratăm cu respect atât clientul, cât și muncitorul.
              </p>
              <p className="font-semibold text-slate-800">
                Ne dorim ca mândria de a spune „am făcut treabă bună” să redevină firească.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-slate-50 px-5 py-20 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-700">Ce ne ghidează</p>
              <h2 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">Respectul se vede în fapte.</h2>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {values.map(({ icon: Icon, title, text }) => (
                <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-xl font-bold text-slate-900">{title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 py-20 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-700">Din lumea construcțiilor</p>
            <h2 className="mt-3 max-w-2xl text-3xl font-bold text-slate-900 sm:text-4xl">
              Fiecare proiect începe cu încredere și se construiește prin grijă.
            </h2>
            <div className="mt-9 grid gap-5 md:grid-cols-3">
              {projectImages.map(({ src, alt, label }) => (
                <figure key={src} className="group relative overflow-hidden rounded-2xl bg-slate-200">
                  <img
                    src={src}
                    alt={alt}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 to-transparent px-5 pb-5 pt-14 text-lg font-bold text-white">
                    {label}
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="mt-4 text-xs text-slate-500">Fotografii ilustrative, cu caracter reprezentativ.</p>
          </div>
        </section>

        <section id="contact" className="scroll-mt-24 bg-slate-950 px-5 py-20 text-white sm:px-8">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-gold-400">Hai să vorbim</p>
              <h2 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">Ai o idee, un proiect sau vrei să ni te alături?</h2>
              <p className="mt-4 leading-relaxed text-slate-300">
                Scrie-ne despre o colaborare, despre echipa de care ai nevoie sau despre cum ai vrea să contribui.
                Mesajul se pregătește în aplicația ta de email și îl trimiți de acolo.
              </p>
              <a
                href="mailto:nordiskgrup@gmail.com"
                className="mt-6 inline-flex items-center gap-2 font-semibold text-gold-300 hover:text-gold-200"
              >
                <Mail className="h-5 w-5" />
                nordiskgrup@gmail.com
              </a>
            </div>

            <form onSubmit={handleContactSubmit} className="rounded-2xl bg-white p-5 text-slate-900 shadow-xl sm:p-8">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  Numele tău
                  <input
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={100}
                    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none transition focus:border-brand-700 focus:ring-4 focus:ring-brand-700/10"
                  />
                </label>
                <label className="text-sm font-semibold">
                  Email
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none transition focus:border-brand-700 focus:ring-4 focus:ring-brand-700/10"
                  />
                </label>
              </div>
              <label className="mt-5 block text-sm font-semibold">
                Subiect
                <select
                  name="subject"
                  required
                  defaultValue=""
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-normal outline-none transition focus:border-brand-700 focus:ring-4 focus:ring-brand-700/10"
                >
                  <option value="" disabled>Alege un subiect</option>
                  {contactSubjects.map((subject) => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </label>
              <label className="mt-5 block text-sm font-semibold">
                Mesaj
                <textarea
                  name="message"
                  required
                  rows={5}
                  maxLength={5000}
                  className="mt-2 w-full resize-y rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none transition focus:border-brand-700 focus:ring-4 focus:ring-brand-700/10"
                />
              </label>
              {formError && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{formError}</p>}
              <button
                type="submit"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 font-semibold text-white transition hover:bg-brand-800 sm:w-auto"
              >
                <Mail className="h-4 w-4" />
                Pregătește emailul
              </button>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Butonul deschide aplicația de email configurată pe dispozitivul tău; mesajul nu este trimis automat de site.
              </p>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
