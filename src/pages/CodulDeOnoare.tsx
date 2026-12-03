import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  Award, 
  Users, 
  Star, 
  AlertTriangle, 
  ArrowRight, 
  CheckSquare, 
  Square,
  MessageSquare,
  ClipboardCheck,
  ShoppingBag,
  Zap,
  TrendingUp
} from 'lucide-react';

export default function CodulDeOnoare() {
  const [hasRead, setHasRead] = useState(false);

  const handleAcceptAndPay = () => {
    if (!hasRead) return;
    window.location.assign('/blue-card');
  };

  const timesFont = { fontFamily: '"Times New Roman", Times, serif' };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      {/* Container principal pe 3 coloane pentru rezoluții mari */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* ================= BARĂ LATERALĂ STÂNGA: Feed & Comunitate (3 coloane) ================= */}
        <aside className="lg:col-span-3 space-y-4 order-2 lg:order-1">
          {/* Widget Feed Live */}
          <div className="bg-slate-900/60 backdrop-blur-md p-4 rounded-2xl border border-[#B8860B]/25 shadow-lg">
            <div className="flex items-center gap-2 mb-3 border-b border-[#B8860B]/25 pb-2">
              <MessageSquare size={16} className="text-[#1877F2]" />
              <h3 style={timesFont} className="font-bold text-sm text-white">Live din Feed</h3>
            </div>
            <div className="space-y-3">
              <div className="p-2.5 rounded-xl bg-slate-950/40 border border-[#B8860B]/20 text-[11px] space-y-1">
                <div className="flex justify-between text-slate-400 font-semibold">
                  <span>Mihai P. (Electrician)</span>
                  <span className="text-[9px] text-gray-500">Acum 5m</span>
                </div>
                <p className="text-slate-300 line-clamp-2">Am finalizat tabloul electric la proiectul din Pipera. Recomand cablurile ignifuge...</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950/40 border border-[#B8860B]/20 text-[11px] space-y-1">
                <div className="flex justify-between text-slate-400 font-semibold">
                  <span>Andrei I. (Instalator)</span>
                  <span className="text-[9px] text-gray-500">Acum 2h</span>
                </div>
                <p className="text-slate-300 line-clamp-2">Atenție la pompele de căldură montate pe timp de îngheț, verificați presiunea...</p>
              </div>
            </div>
            <Link to="/feed" className="block text-center text-[10px] text-blue-400 font-bold uppercase tracking-wider mt-4 hover:underline">
              Vezi tot fluxul live →
            </Link>
          </div>

          {/* Widget Statistici */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-4 rounded-2xl border border-[#B8860B]/25 shadow-lg text-center space-y-2">
            <TrendingUp size={20} className="text-emerald-500 mx-auto" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Activitate Breaslă</h4>
            <div className="grid grid-cols-2 gap-2 pt-1 text-center">
              <div className="p-2 bg-slate-900 rounded-xl border border-[#B8860B]/20">
                <span className="block text-base font-bold text-white">700+</span>
                <span className="text-[9px] text-slate-500">Membri</span>
              </div>
              <div className="p-2 bg-slate-900 rounded-xl border border-[#B8860B]/20">
                <span className="block text-base font-bold text-emerald-400">98%</span>
                <span className="text-[9px] text-slate-500">Scor Încredere</span>
              </div>
            </div>
          </div>
        </aside>
        {/* ================= COLOANA CENTRALĂ: Regulament (6 coloane) ================= */}
        <main className="lg:col-span-6 space-y-6 order-1 lg:order-2 bg-slate-900/60 backdrop-blur-md p-5 sm:p-8 rounded-3xl border border-[#B8860B]/25 shadow-2xl">
          
          {/* Header Pagina */}
          <div className="text-center space-y-2 border-b border-[#B8860B]/25 pb-5">
            <div className="w-14 h-14 bg-blue-500/10 text-[#1877F2] rounded-2xl flex items-center justify-center mx-auto border border-blue-500/20">
              <ShieldCheck size={28} />
            </div>
            <h1 style={timesFont} className="text-xl sm:text-3xl font-bold tracking-tight text-white">
              Codul de Onoare BlueCard
            </h1>
            <p className="text-[10px] sm:text-xs text-blue-400 font-medium tracking-wide uppercase">
              Regulamentul oficial și asumarea eticii profesionale
            </p>
          </div>

          {/* Text Scroll Regulament */}
          <div className="space-y-5 text-xs sm:text-sm text-slate-300 leading-relaxed max-h-[400px] overflow-y-auto pr-2 border-b border-[#B8860B]/20 pb-4">
            
            <section className="space-y-1.5 bg-blue-500/5 p-3.5 rounded-xl border border-blue-500/10">
              <h2 style={timesFont} className="text-sm font-bold text-white flex items-center gap-2">
                <Award className="text-blue-400" size={14} /> Preambul: Simbolistica BlueCard
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300">
                Cardul Albastru (<strong>BlueCard</strong>) este simbolul excelenței și integrității în construcții. Culoarea albastră semnifică încrederea și structura sigură. Purtarea sa obligă la respectarea cuvântului dat și respingerea lucrului de mântuială.
              </p>
            </section>

            <section className="space-y-1">
              <h2 style={timesFont} className="text-xs sm:text-sm font-bold text-white">
                Capitolul I: Relațiile dintre Deținători (Solidaritatea)
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Membrii breslei nu își denigrează colegii în fața clienților. Competiția se bazează pe calitate, fiind interzisă subminarea ofertelor deja agreate.
              </p>
            </section>

            <section className="space-y-1">
              <h2 style={timesFont} className="text-xs sm:text-sm font-bold text-white">
                Capitolul II: Relațiile cu Clientul (Încrederea)
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Transparența financiară totală este obligatorie. Orice modificare de deviz va fi comunicată în scris. Punctualitatea și curățenia definesc demnitatea muncii noastre.
              </p>
            </section>

            <section className="space-y-1">
              <h2 style={timesFont} className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                <Users size={14} className="text-indigo-400" /> Capitolul III: Sistemul de Co-Garantare
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Pentru trecerea verificărilor avansate, sunt necesare recomandările formale de la <strong>exact 2 deținători activi</strong>. Răspunderea garantului este una morală și limitată legal.
              </p>
            </section>

            <section className="space-y-1">
              <h2 style={timesFont} className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                <AlertTriangle size={14} className="text-amber-500" /> Capitolul IV: Regula celor Trei Propuneri
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Un membru este eliminat definitiv la strângerea a 3 reclamații grave validate de la clienți, sau la propunerea argumentată a 3 deținători independenți de card.
              </p>
            </section>
          </div>

          {/* Zona de Bifa și Plată */}
          <div className="space-y-4">
            <div 
              onClick={() => setHasRead(!hasRead)} 
              className="flex items-start gap-2.5 p-3 bg-slate-950 rounded-xl border border-[#B8860B]/25 cursor-pointer select-none hover:border-slate-750 transition-colors"
            >
              <div className="text-[#1877F2] shrink-0 mt-0.5">
                {hasRead ? <CheckSquare size={18} /> : <Square size={18} />}
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300">
                <span className="font-bold text-white">Am citit și îmi asum regulamentul.</span> Confirm acceptarea normelor de conduită, etică și a sistemului de recomandări.
              </p>
            </div>

            <button
              onClick={handleAcceptAndPay}
              disabled={!hasRead}
              className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold transition-all shadow-md ${
                hasRead 
                  ? 'bg-[#1877F2] hover:bg-[#166fe5] text-white cursor-pointer' 
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-40'
              }`}
            >
              <span>Continuă spre verificare și activare</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </main>
        {/* ================= BARĂ LATERALĂ DREAPTA: Chestionare & Marketplace (3 coloane) ================= */}
        <aside className="lg:col-span-3 space-y-4 order-3">
          {/* Widget Chestionare */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 text-slate-900">
            <div className="flex items-center gap-2 mb-3 border-b border-gray-100 pb-2">
              <ClipboardCheck size={16} className="text-[#1877F2]" />
              <h3 style={timesFont} className="font-bold text-sm text-gray-900">Chestionare Gratuite</h3>
            </div>
            <p className="text-[11px] text-gray-500 mb-3">Verifică-ți nivelul și obține insigne profesionale direct pe profilul tău BlueCard.</p>
            <Link to="/chestionare" className="block text-center text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2 rounded-xl transition no-underline">
              Începe un test rapid
            </Link>
          </div>

          {/* Widget Marketplace (Anunțuri Sponsorizate) */}
          <div className="bg-slate-900/60 backdrop-blur-md p-4 rounded-2xl border border-[#B8860B]/25 shadow-lg">
            <div className="flex items-center justify-between mb-3 border-b border-[#B8860B]/25 pb-2">
              <div className="flex items-center gap-2">
                <ShoppingBag size={16} className="text-amber-500" />
                <h3 style={timesFont} className="font-bold text-sm text-white">Marketplace Scule</h3>
              </div>
              <span className="text-[8px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded-full font-mono flex items-center gap-0.5">
                <Zap size={8} /> TOP
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 p-1.5 rounded-xl bg-slate-950/30 border border-[#B8860B]/20 hover:border-slate-750 transition-colors cursor-pointer">
                <div className="w-10 h-10 bg-slate-800 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold text-slate-400">Kit</div>
                <div className="min-w-0">
                  <h4 className="text-[11px] font-bold text-white truncate">Trusă Scule Profesionale</h4>
                  <p className="text-[10px] text-emerald-400 font-semibold">450 RON</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-1.5 rounded-xl bg-slate-950/30 border border-[#B8860B]/20 hover:border-slate-750 transition-colors cursor-pointer">
                <div className="w-10 h-10 bg-slate-800 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold text-slate-400">Laser</div>
                <div className="min-w-0">
                  <h4 className="text-[11px] font-bold text-white truncate">Nivelă Laser Autonivelantă</h4>
                  <p className="text-[10px] text-emerald-400 font-semibold">290 RON</p>
                </div>
              </div>
            </div>
          </div>
        </aside>

      </div>
    </div>
  );
}
