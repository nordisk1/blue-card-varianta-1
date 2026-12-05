import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Users, GraduationCap, Award, CheckCircle2, ChevronDown, Lock, ExternalLink } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/use-auth';

export default function CardinalsPage() {
  const { user, profile } = useAuth();
  const userHasBlueCardAccount = Boolean(user && profile?.blue_card_active);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [formData, setFormData] = useState({ curs: '', telefon: '', mesaj: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<null | 'success' | 'error'>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userHasBlueCardAccount) return;
    setIsSubmitting(true);
    setSubmitStatus(null);
    try {
      const { error } = await supabase.from('cardinals_applications').insert({
        course: formData.curs,
        phone: formData.telefon.trim(),
        message: formData.mesaj.trim() || null,
      });
      if (error) throw error;
      setSubmitStatus('success');
      setFormData({ curs: '', telefon: '', mesaj: '' });
    } catch {
      setSubmitStatus('error');
    }
    setIsSubmitting(false);
  };

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: 'Cardinals × Blue Card – Centru de Calificare Profesională',
    url: 'https://www.bluecard.ro/cardinals',
    description:
      'Centru autorizat de calificare profesională pentru meserii în construcții și instalații, cu diplome recunoscute de Ministerul Muncii și Ministerul Educației.',
    sameAs: ['https://cardinals.ro'],
  };

  return (
    <>
      <Helmet>
        <title>Cardinals × Blue Card – Cursuri de Calificare Profesională în Construcții</title>
        <meta
          name="description"
          content="Centru autorizat de calificare profesională în construcții. Cursuri acreditate de maximum 6 luni pentru instalator panouri fotovoltaice, electrician, izolator termic nZEB, instalator sanitare și gaze."
        />
        <meta
          name="keywords"
          content="Cardinals, cursuri calificare construcții, calificare profesională, instalator panouri fotovoltaice, electrician, izolator termic nZEB, instalator gaze, diplome BNR, Blue Card România"
        />
        <link rel="canonical" href="https://www.bluecard.ro/cardinals" />
        <meta name="robots" content="index, follow" />

        <meta property="og:type" content="website" />
        <meta property="og:locale" content="ro_RO" />
        <meta property="og:site_name" content="Blue Card România" />
        <meta property="og:url" content="https://www.bluecard.ro/cardinals" />
        <meta
          property="og:title"
          content="Cardinals × Blue Card – Cursuri de Calificare Profesională în Construcții"
        />
        <meta
          property="og:description"
          content="Învață o meserie recunoscută și validează-ți profilul profesional Blue Card cu diplome oficiale emise în parteneriat cu Ministerul Muncii și Ministerul Educației."
        />

        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content="Cardinals × Blue Card – Cursuri de Calificare Profesională"
        />
        <meta
          name="twitter:description"
          content="Cursuri acreditate în construcții: panouri fotovoltaice, electrician, izolator nZEB, instalator."
        />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Helmet>

      <div className="bg-slate-50 min-h-screen font-sans antialiased text-slate-600">
      {/* Top Header integrat Blue Card */}
      <div className="bg-white border-b border-slate-100 px-6 py-4 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-900 tracking-tight text-lg">
              Cardinals <span className="text-blue-600">× Blue Card</span>
            </span>
          </div>
          <nav className="flex items-center gap-6">
            <div className="relative">
              <button 
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-1 text-sm font-semibold text-slate-700 hover:text-blue-600 transition-colors"
              >
                Chestionare <ChevronDown className="w-4 h-4" />
              </button>
              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-100 rounded-xl shadow-lg py-2">
                  <a href="#cursuri" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600">Cursuri Calificare</a>
                  <a href="/chestionare" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600">Chestionare Auto-Evaluare</a>
                </div>
              )}
            </div>
            <a href="#inscrieri" className="bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors">Înscrie-te</a>
          </nav>
        </div>
      </div>
      {/* Hero Section */}
      <div className="bg-white py-20 px-6 border-b border-slate-100">
        <div className="max-w-4xl mx-auto text-center">
          <span className="text-blue-600 font-bold text-xs uppercase tracking-widest bg-blue-50 px-4 py-1.5 rounded-full inline-block mb-4">
            Centru Autorizat de Calificare Profesională
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 tracking-tight">
            Învață o Meserie Recunoscută. <br />
            <span className="text-blue-600">Validează-ți Profilul Profesional.</span>
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto mb-6">
            Diplome oficiale tipărite de Imprimeria Națională BNR, emise în parteneriat cu Ministerul Muncii și Ministerul Educației. Treci de la muncă necalificată la statutul de profesionist atestat.
          </p>
          <a 
            href="https://cardinals.ro" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 underline underline-offset-4"
          >
            Vizitează site-ul original Cardinals <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Avantaje si Diferentiere */}
      <div className="max-w-6xl mx-auto py-16 px-6">
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center mb-6">
              <GraduationCap className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Cursuri Acreditate</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Pregătire teoretică și practică accelerată de maximum 6 luni, cu programe flexibile adaptate celor care lucrează deja în șantier.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center mb-6">
              <Award className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Meserii de Viitor & nZEB</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              De la specializări clasice ca electrician sau instalator, până la cursuri moderne pentru sisteme fotovoltaice și izolatori termici.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center mb-6">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Experiență de 15+ Ani</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              O structură solidă pornită în 2005, axată pe integrarea sigură pe piața muncii și eliminarea incertitudinii profesionale.
            </p>
          </div>
        </div>
        {/* Sectiunea Cursuri */}
        <div id="cursuri" className="mb-20 scroll-mt-24">
          <div className="mb-12">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
              Calificări disponibile pentru validarea ecusonului
            </h2>
            <p className="text-slate-600">Alege specializarea potrivită pentru a obține recunoașterea pe platformă.</p>
          </div>
          
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[
              'Instalator Panouri Fotovoltaice',
              'Izolator Termic (Sisteme nZEB)',
              'Electrician de Joasă/Medie Tensiune',
              'Instalator Tehnico-Sanitar și Gaze',
              'Tehnician Constructor / Instalații',
              'Montator Gips Carton (Rigipsar)',
              'Zidar, Pietrar și Tencuitor',
              'Dulgher, Tâmplar și Parchetar',
              'Mașinist Utilaje (Buldozer-Excavator)'
            ].map((curs, index) => (
              <div key={index} className="bg-white p-5 rounded-2xl border border-slate-100 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
                <span className="font-semibold text-slate-800 text-sm">{curs}</span>
              </div>
            ))}
          </div>
        </div>
        {/* Sectiunea Formular Trimitere Date */}
        <div id="inscrieri" className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl p-8 md:p-12 text-white relative overflow-hidden shadow-xl max-w-4xl mx-auto scroll-mt-24">
          <div className="relative z-10 grid md:grid-cols-5 gap-8 items-center">
            <div className="md:col-span-2">
              <h2 className="text-3xl font-extrabold mb-4 leading-tight">Aplică Securizat</h2>
              <p className="text-blue-100 text-sm leading-relaxed mb-4">
                Datele tale sunt trimise direct în baza de date securizată a centrului de formare pentru procesarea rapidă a dosarului.
              </p>
              <div className="bg-white/10 p-4 rounded-xl border border-white/10 text-xs text-blue-100 space-y-1">
                <span className="font-bold block mb-1">Acte necesare ulterior:</span>
                <div>• Carte de Identitate & Certificat Naștere</div>
                <div>• Act de Studii minim solicitat</div>
                <div>• Adeverință medicală vizată</div>
              </div>
            </div>

            <div className="md:col-span-3 bg-white text-slate-900 p-6 md:p-8 rounded-2xl shadow-inner relative">
              {!userHasBlueCardAccount && (
                <div className="absolute inset-0 bg-slate-900/95 rounded-2xl backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 z-20">
                  <Lock className="w-10 h-10 text-blue-500 mb-3" />
                  <h4 className="text-white font-bold text-lg mb-1">Formular Restricționat</h4>
                  <p className="text-slate-400 text-xs max-w-xs mb-4">
                    Pentru a trimite datele direct în baza de date, trebuie să ai un cont activ și verificat pe platforma noastră.
                  </p>
                  <a href="/cont?mode=signin&redirect=/cardinals%23inscrieri" className="bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
                    Autentificare / Înregistrare
                  </a>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Selectează Cursul</label>
                  <select name="curs" value={formData.curs} onChange={handleInputChange} required className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-600">
                    <option value="">Alege calificarea...</option>
                    <option value="fotovoltaice">Instalator Panouri Fotovoltaice</option>
                    <option value="electrician">Electrician</option>
                    <option value="izolator">Izolator Termic (nZEB)</option>
                    <option value="instalator">Instalator Sanitari/Gaze</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Număr Telefon</label>
                  <input type="tel" name="telefon" value={formData.telefon} onChange={handleInputChange} required placeholder="07xx xxx xxx" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Note Suplimentare</label>
                  <textarea name="mesaj" value={formData.mesaj} onChange={handleInputChange} placeholder="Mențiuni despre dosar sau experiență..." rows={2} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-600" />
                </div>
                <button type="submit" disabled={isSubmitting} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition-colors text-sm disabled:opacity-50">
                  {isSubmitting ? 'Se trimite în baza de date...' : 'Trimite Aplicația'}
                </button>
                {submitStatus === 'success' && <p className="text-green-600 text-center text-xs font-bold mt-2">✓ Înregistrat cu succes direct în baza de date!</p>}
                {submitStatus === 'error' && <p className="text-red-600 text-center text-xs font-bold mt-2">✕ Eroare la salvare. Reîncearcă.</p>}
              </form>
            </div>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl"></div>
        </div>
      </div>
      </div>
    </>
  );
}
