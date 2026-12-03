import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  GraduationCap, ShieldCheck, CheckCircle2, QrCode, Users, ChevronDown, 
  Award, Compass, Briefcase, HelpCircle, BookOpen, Rss, Landmark 
} from 'lucide-react';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';

const RECOMMENDATIONS = [
  { id: 1, name: "Andrei Ionescu", role: "Instalator", initial: "AI" },
  { id: 2, name: "Mihai Popa", role: "Electrician", initial: "MP" },
  { id: 3, name: "Elena Radu", role: "Designer", initial: "ER" }
];

export default function HeroSection() {
  const { user, profile } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const displayName = profile?.full_name || (user ? 'Membru Blue Card' : 'Mihai Popescu');
  const jobTitle = profile?.profession || 'Dulgher-Tâmplar, Electrician';
  const subCode = profile?.user_id ? profile.user_id.slice(0, 8).toUpperCase() : 'BC-77892';
  const times = { fontFamily: '"Times New Roman", Times, serif' };

  useEffect(() => {
    if (!user) return setIsAdmin(false);
    let isMounted = true;
    supabase.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => {
        if (isMounted) setIsAdmin(Boolean(data));
      });
    return () => { isMounted = false; };
  }, [user]);

  return (
    <section className="relative min-h-screen bg-[#060b13] text-white flex flex-col justify-center px-4 py-8 overflow-hidden font-sans select-none">
      {/* Background ambiental discret */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.04),transparent_75%)] pointer-events-none" />
      
      <div className="max-w-md mx-auto w-full space-y-6 relative z-10 text-center">
        
        {/* Titlu și Insignă v4.1 */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full text-[10px] uppercase font-mono tracking-wider text-blue-400">
            <ShieldCheck className="w-3.5 h-3.5" /> <span>Sistem Verificare v4.1</span>
          </div>
          <h1 style={times} className="text-3xl font-normal tracking-tight text-slate-100 leading-tight">
            Registrul Profesioniștilor Verificați
          </h1>
          <p className="text-[10px] text-slate-500 max-w-xs mx-auto leading-tight">
            Platforma se află în faza de testare și este supusă modificărilor ulterioare.
          </p>
        </div>
        {/* Card Realist Stilizat (Suprapunere peste Imaginea din Public) */}
        <div className="relative aspect-[1.91/1] w-full rounded-2xl border border-blue-900/40 bg-[#091524] text-left shadow-2xl overflow-hidden group">
          {/* Imaginea de fundal oficială a cardului */}
          <img 
            src="/card-fizic.jpg" 
            alt="Blue Card Background" 
            className="absolute inset-0 w-full h-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-[1.01]" 
          />
          
          {/* Overlay pentru contrast textil */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent pointer-events-none" />

          {/* Conținutul Cardului (Datele Dinamice Suprapuse) */}
          <div className="absolute inset-0 p-5 flex flex-col justify-between text-white font-sans tracking-wide">
            
            {/* Header: Logo & Branding text */}
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <div className="text-amber-400 font-black tracking-tighter text-lg font-mono">BC</div>
                <div>
                  <h2 className="text-sm font-black tracking-wider text-slate-100 uppercase leading-none">BLUE CARD</h2>
                  <p className="text-[7px] text-slate-400 font-light mt-0.5">Profesionist Verificat în Construcții</p>
                </div>
              </div>
              {isAdmin && <span className="bg-red-500/20 text-red-400 text-[7px] font-mono px-1.5 py-0.5 rounded border border-red-500/30">ADMIN</span>}
            </div>

            {/* Secțiunea Centrală: Datele de Identificare */}
            <div className="space-y-1 my-auto">
              <div className="text-[10px] sm:text-xs font-medium uppercase text-slate-200">
                <span className="text-slate-400 font-light text-[9px] block">NUME:</span> {displayName}
              </div>
              <div className="text-[9px] sm:text-[10px] font-medium text-slate-200">
                <span className="text-slate-400 font-light text-[8px] block">STATUT:</span> {profile?.blue_card_active ? 'BLUE CARD ACTIV' : 'PREZENTARE'}
              </div>
              <div className="text-[9px] sm:text-[10px] font-medium text-slate-200 truncate">
                <span className="text-slate-400 font-light text-[8px] block">CALIFICĂRI:</span> {jobTitle}
              </div>
            </div>

            {/* Footer Card: ID, Valabilitate și QR Code în dreapta jos */}
            <div className="flex justify-between items-end pt-1 border-t border-white/5">
              <div className="space-y-0.5">
                <p className="text-[8px] text-slate-400 font-light">ID PROFIL / VALABILITATE</p>
                <p className="font-mono text-[10px] text-blue-400 font-bold">{subCode} <span className="text-slate-300 font-sans ml-2">VALABILITATE CONFORM CONTULUI</span></p>
              </div>
              <div className="bg-white/90 p-1 rounded-md shadow-inner border border-white/20 transition-colors group-hover:bg-white">
                <QrCode className="w-7 h-7 text-slate-900" />
              </div>
            </div>
          </div>
        </div>

        {/* Caseta Premium Expandabilă cu Scris Galben */}
        <motion.div layout onClick={() => setExpanded(!expanded)} className="bg-gradient-to-r from-slate-950 to-indigo-950 border border-slate-800 rounded-xl p-3.5 text-left cursor-pointer transition-all hover:border-slate-700 relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-blue-600 text-[8px] uppercase font-black tracking-wider px-2.5 py-0.5 rounded-bl-md text-white">Verificat</div>
          <div className="flex justify-between items-center">
            <div>
              <span className="text-[8px] uppercase font-bold text-blue-400 font-mono tracking-wider">Partener Recomandat</span>
              <h3 className="text-xs font-black text-white" style={times}>Bluecard / Nordisk</h3>
            </div>
            <motion.div animate={{ rotate: expanded ? 180 : 0 }} className="text-slate-400 bg-slate-900/80 p-0.5 rounded border border-slate-800"><ChevronDown className="w-3.5 h-3.5" /></motion.div>
          </div>
          <AnimatePresence>
            {expanded && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-2.5 pt-2.5 border-t border-slate-800/80 grid grid-cols-2 gap-1.5 text-center text-[9px] font-bold font-sans">
                <Link to="/nordisk" className="bg-[#FFD700] text-[#0c2142] py-2 rounded-lg flex items-center justify-center gap-1"><Briefcase className="w-3 h-3" /> Construiește</Link>
                <Link to="/membri" className="bg-slate-900 border border-slate-800 py-2 rounded-lg flex items-center justify-center gap-1 text-slate-200"><Compass className="w-3 h-3 text-blue-400" /> Caută Membri</Link>
                <Link to="/solicita" className="bg-blue-600 py-2 rounded-lg flex items-center justify-center gap-1 text-white shadow"><Award className="w-3 h-3" /> Solicită Card</Link>
                <Link to="/feed" className="bg-slate-900 border border-slate-800 py-2 rounded-lg flex items-center justify-center gap-1 text-slate-200"><Rss className="w-3 h-3 text-blue-400" /> Feed Live</Link>
                <Link to="/cod-de-onoare" className="bg-slate-900 border border-slate-800 py-2 rounded-lg flex items-center justify-center gap-1 text-slate-200"><ShieldCheck className="w-3 h-3 text-emerald-400" /> Cod Onoare</Link>
                <Link to="/chestionare" className="bg-slate-900 border border-slate-800 py-2 rounded-lg flex items-center justify-center gap-1 text-slate-200"><BookOpen className="w-3 h-3 text-amber-400" /> Chestionare</Link>
                <Link to="/sindicat" className="bg-slate-900 border border-slate-800 py-2 rounded-lg flex items-center justify-center gap-1 text-slate-200"><Landmark className="w-3 h-3 text-orange-400" /> Sindicat</Link>
                {isAdmin && <Link to="/admin-secret-dashboard" className="col-span-2 bg-red-500/10 text-red-400 py-1.5 rounded-lg border border-red-500/20">Panou Admin</Link>}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Recomandări Orizontale */}
        <div className="space-y-1.5 pt-0.5">
          <p className="text-[8px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-center gap-1"><Users className="w-3 h-3" /> Recomandări de astăzi</p>
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none snap-x">
            {RECOMMENDATIONS.map((rec) => (
              <div key={rec.id} className="bg-slate-900/40 border border-slate-900/80 rounded-xl p-2 w-24 shrink-0 snap-start flex flex-col items-center gap-1">
                <div className="w-5 h-5 bg-blue-600/10 border border-blue-500/20 rounded-full flex items-center justify-center text-[8px] font-bold text-blue-400">{rec.initial}</div>
                <div className="min-w-0 w-full text-[9px]"><p className="font-medium text-slate-200 truncate">{rec.name}</p><p className="text-[8px] text-slate-500 truncate">{rec.role}</p></div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center pt-1 text-[9px] text-slate-600 font-light flex justify-center gap-3">
          <span>Confidențialitate</span><span>·</span><span>Termeni</span><span>·</span><span>Blue Card © 2026</span>
        </div>
      </div>
    </section>
  );
}
