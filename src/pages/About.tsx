import React from 'react';
import { ShieldCheck, Users, Globe, Target, Award, CheckCircle2 } from 'lucide-react';

export default function About() {
  return (
    <div className="bg-slate-50 min-h-screen font-sans">
      {/* Hero Section */}
      <div className="bg-white py-24 px-6 border-b border-slate-100 relative overflow-hidden">
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <span className="text-blue-600 font-bold text-xs uppercase tracking-widest bg-blue-50 px-4 py-1.5 rounded-full inline-block mb-4">
            Ecosistemul Valorilor în Construcții
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 tracking-tight leading-tight">
            Identitate Digitală. <br />
            <span className="text-blue-600">Demnitate Profesională.</span>
          </h1>
          <p className="text-xl text-slate-600 leading-relaxed max-w-3xl mx-auto">
            Nu suntem o piață digitală a compromisurilor. Suntem prima platformă din România născută din nevoia de a aduce structura, protecția și standardele de tip sindicat profesional direct în era digitală.
          </p>
        </div>
      </div>
      {/* Povestea Noastră & Utilitatea */}
      <div className="max-w-6xl mx-auto py-20 px-6">
        <div className="grid md:grid-cols-2 gap-12 items-center mb-24">
          <div>
            <h2 className="text-3xl font-extrabold text-slate-900 mb-6 tracking-tight">
              Povestea din spatele platformei
            </h2>
            <p className="text-slate-600 mb-4 leading-relaxed">
              Ideea a prins contur urmărind bunele practici ale asociațiilor de protecție profesională europene și structura solidă de sprijin a sindicatelor din domeniul construcțiilor. Am realizat că piața locală are nevoie de mai mult decât simple liste cu anunțuri. Are nevoie de un garant al demnității muncii bine făcute.
            </p>
            <p className="text-slate-600 mb-6 leading-relaxed">
              Misiunea noastră nu este să facilităm negocieri agresive de preț, ci să emitem o certificare digitală unică. Oferim meșterilor, inginerilor și firmelor corecte un scut de încredere, iar beneficiarilor o certitudine absolută.
            </p>
            
            <div className="space-y-4">
              <div className="flex gap-4 items-start">
                <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shrink-0 mt-1">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">Filtru de competență real</h4>
                  <p className="text-slate-600 text-sm">Fiecare membru trece printr-o validare manuală a istoricului și abilităților.</p>
                </div>
              </div>
              <div className="flex gap-4 items-start">
                <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shrink-0 mt-1">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">Apartenență colectivă</h4>
                  <p className="text-slate-600 text-sm">Unificăm specialiștii sub aceleași standarde tehnice și morale.</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="relative">
            <div className="bg-gradient-to-tr from-blue-600 to-blue-700 rounded-3xl p-1 text-white shadow-xl overflow-hidden aspect-[4/3] flex items-center justify-center">
              <img 
                src="https://newlightdigital.com" 
                alt="Interfață Digitală Profesională" 
                className="w-full h-full object-cover rounded-[22px] opacity-90 mix-blend-luminosity hover:mix-blend-normal transition-all duration-500"
              />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-2xl shadow-lg border border-slate-100 hidden sm:block max-w-xs">
              <p className="text-sm font-bold text-slate-900 mb-1">Standardul de Mâine</p>
              <p className="text-xs text-slate-500">Un mediu ghidat de reglementări stricte și etică profesională.</p>
            </div>
          </div>
        </div>
        {/* Pilonii Diferențierii */}
        <div className="mb-24">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold text-slate-900 mb-4 tracking-tight">
              Cum ne diferențiem fundamental
            </h2>
            <p className="text-slate-600">
              Majoritatea platformelor transformă construcțiile într-o licitație haotică de volum. Noi ne concentrăm pe valoarea intrinsecă a muncii.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:border-blue-100 transition-colors">
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center mb-6">
                <ShieldCheck className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Axat pe Valori, nu pe Profit</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                Nu vindem lead-uri și nu taxăm la procent din tranzacții. Protejăm demnitatea muncii prin promovarea corectitudinii și refuzul practicilor abuzive.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:border-blue-100 transition-colors">
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center mb-6">
                <Target className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Standarde nZEB și Viitor</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                Educăm și susținem comunitatea pentru a implementa clădiri cu consum de energie aproape zero. Construim sustenabil pentru generațiile viitoare.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:border-blue-100 transition-colors">
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center mb-6">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Solidaritate Profesională</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                Suntem un nucleu care apără interesele specialiștilor din șantiere. Oferim instrumente digitale pentru a combate munca la negru și neseriozitatea.
              </p>
            </div>
          </div>
        </div>
        {/* Secțiunea Statistici și Vizualizare Dual-Color */}
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl p-8 md:p-12 text-white relative overflow-hidden shadow-xl">
          <div className="grid md:grid-cols-2 gap-12 items-center relative z-10">
            <div>
              <span className="text-blue-200 font-semibold text-sm tracking-wider uppercase block mb-3">
                De Ce Blue Card?
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold mb-6 leading-tight">
                O singură platformă pentru a-ți demonstra valoarea pe piață
              </h2>
              <p className="text-blue-100 mb-6 leading-relaxed">
                Prin emiterea cardului digital de identitate profesională, rezolvăm cea mai mare problemă din domeniul construcțiilor: lipsa de încredere predictibilă.
              </p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-blue-200 shrink-0 mt-0.5" />
                  <span className="text-blue-100 text-sm">Portofoliu digital securizat și imposibil de falsificat.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-blue-200 shrink-0 mt-0.5" />
                  <span className="text-blue-100 text-sm">Sistem de recenzii bazat pe evaluări etice, nu pe algoritmi comerciali.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-blue-200 shrink-0 mt-0.5" />
                  <span className="text-blue-100 text-sm">Acces direct la resurse colective de învățare și standarde europene.</span>
                </li>
              </ul>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 text-center">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-80" />
                <div className="text-2xl font-bold">1000+</div>
                <div className="text-xs text-blue-200 uppercase tracking-wider">Membri</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 text-center">
                <Award className="w-8 h-8 mx-auto mb-2 opacity-80" />
                <div className="text-2xl font-bold">Verificați</div>
                <div className="text-xs text-blue-200 uppercase tracking-wider">Profesioniști</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 text-center col-span-2">
                <Globe className="w-8 h-8 mx-auto mb-2 opacity-80" />
                <div className="text-2xl font-bold">Acoperire Națională</div>
                <div className="text-xs text-blue-200 uppercase tracking-wider">România</div>
              </div>
            </div>
          </div>
          {/* Decorativ */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl"></div>
        </div>
      </div>
    </div>
  );
}
