import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  ShieldCheck, QrCode, Users, ChevronDown,
  Award, Compass, Briefcase, BookOpen, Rss, Landmark, ArrowUpRight
} from 'lucide-react';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';

interface RecommendedProfile {
  user_id: string;
  full_name: string;
  profession: string | null;
  avatar_url: string | null;
  slug: string;
  account_category: 'individual' | 'company';
}

const pageLinks = [
  { label: 'Caută membri', path: '/membri' },
  { label: 'Feed comunitate', path: '/feed' },
  { label: 'Marketplace', path: '/marketplace' },
  { label: 'Revistă', path: '/revista' },
  { label: 'Întrebări și răspunsuri', path: '/comunitate/intrebari' },
  { label: 'Construiește cu noi', path: '/nordisk' },
  { label: 'Blue Card', path: '/blue-card' },
  { label: 'Abonamente', path: '/solicita' },
  { label: 'Comandă card', path: '/comanda-card' },
  { label: 'Chestionare', path: '/chestionare' },
  { label: 'Cursuri Cardinals', path: '/cardinals' },
  { label: 'Sindicat', path: '/sindicat' },
  { label: 'Cod de onoare', path: '/cod-de-onoare' },
  { label: 'Afiliere', path: '/afiliere' },
  { label: 'Profile demonstrative', path: '/exemple-profile' },
  { label: 'Despre noi', path: '/despre-noi' },
  { label: 'Termeni și condiții', path: '/termeni-si-conditii' },
  { label: 'Confidențialitate', path: '/confidentialitate' },
  { label: 'Harta site-ului', path: '/sitemap' },
];

export default function HeroSection() {
  const { user, profile } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [recommendations, setRecommendations] = useState<RecommendedProfile[]>([]);
  const isAdmin =
    Boolean(profile) &&
    user?.email?.toLowerCase() === 'nordiskgrup@gmail.com';

  const displayName = profile?.full_name || (user ? 'Membru Blue Card' : 'PREVIEW CARD');
  const jobTitle =
    profile?.profession ||
    (profile?.account_category === 'company'
      ? 'Reprezentant companie'
      : 'Profesioniști verificați în construcții');
  const subCode = profile?.user_id ? profile.user_id.slice(0, 8).toUpperCase() : 'BC · PREVIEW';
  const times = { fontFamily: '"Times New Roman", Times, serif' };
  const profileDestination = user
    ? profile?.slug
      ? `/profil/${profile.slug}`
      : '/cont'
    : '/cont?mode=signup';

  useEffect(() => {
    let cancelled = false;
    let idleId: number | undefined;
    let timerId: number | undefined;

    const loadRecommendations = async () => {
      let query = supabase
        .from('public_profiles')
        .select('user_id, full_name, profession, avatar_url, slug, account_category')
        .eq('profile_completed', true)
        .eq('account_status', 'active')
        .not('slug', 'is', null)
        .order('created_at', { ascending: false })
        .limit(user?.id ? 4 : 3);

      if (user?.id) query = query.neq('user_id', user.id);

      const { data, error } = await query;
      if (cancelled || error) return;
      setRecommendations((data as RecommendedProfile[] | null)?.slice(0, 3) ?? []);
    };

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(
        () => void loadRecommendations(),
        { timeout: 1500 },
      );
    } else {
      timerId = window.setTimeout(() => void loadRecommendations(), 1000);
    }

    return () => {
      cancelled = true;
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [user?.id]);

  return (
    <section className="relative min-h-screen bg-fb-bg text-fb-text-main flex flex-col justify-center px-4 py-6 sm:py-8 lg:px-8 overflow-hidden font-sans select-none">
      {/* Background ambiental discret */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(24,119,242,0.05),transparent_75%)] pointer-events-none" />

      <div className="relative z-10 mx-auto w-full max-w-[1440px] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)_minmax(0,1fr)] lg:items-center lg:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)_minmax(0,1fr)] xl:gap-10">
        <nav aria-label="Pagini Blue Card" className="hidden lg:block">
          <div className="rounded-lg bg-fb-card p-4 shadow-sm xl:p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-fb-blue">Descoperă platforma</p>
            <h2 className="mt-1 text-[17px] font-semibold text-fb-text-main" style={times}>Navigare rapidă</h2>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {pageLinks.map(({ label, path }) => (
                <Link
                  key={path}
                  to={path}
                  className="group flex min-h-11 items-center justify-between gap-1 rounded-lg bg-transparent px-2.5 py-2 text-left text-[13px] font-semibold leading-tight text-fb-text-main transition-colors hover:bg-fb-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fb-blue"
                >
                  <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
                  <ArrowUpRight aria-hidden="true" className="h-3 w-3 shrink-0 text-blue-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              ))}
              <Link
                to={user ? '/cont' : '/cont?mode=signup'}
                className="flex min-h-11 items-center justify-between gap-1 rounded-md bg-fb-blue px-2.5 py-2 text-left text-[13px] font-bold leading-tight text-white transition-colors hover:bg-[#166FE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fb-blue"
              >
                {user ? 'Contul meu' : 'Creează cont'}
                <ArrowUpRight aria-hidden="true" className="h-3 w-3 shrink-0 text-blue-300" />
              </Link>
            </div>
          </div>
        </nav>

      <div className="max-w-md mx-auto w-full space-y-6 text-center">
        
        {/* Titlu și Insignă v4.1 */}
        <div className="space-y-2 pt-4 sm:pt-0">
          <div className="inline-flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full text-[10px] uppercase font-mono tracking-wider text-blue-400">
            <ShieldCheck className="w-3.5 h-3.5" /> <span>Sistem Verificare v4.1</span>
          </div>
          <h1 style={times} className="text-[28px] sm:text-3xl font-normal tracking-tight text-fb-text-main leading-tight">
            Registrul Profesioniștilor Verificați
          </h1>
          <p className="max-w-xs text-[13px] leading-relaxed text-fb-text-sec mx-auto">
            Platforma se află în faza de testare și este supusă modificărilor ulterioare.
          </p>
        </div>
        {/* Card stilizat fără date fictive rasterizate */}
        <Link
          to={profileDestination}
          aria-label={user ? 'Deschide profilul meu Blue Card' : 'Creează un cont Blue Card'}
          className="group relative block aspect-[1.35/1] w-full overflow-hidden rounded-2xl border border-blue-900/40 bg-[#091524] text-left shadow-2xl transition hover:-translate-y-0.5 hover:shadow-[0_20px_50px_rgba(15,23,42,0.28)] focus:outline-none focus-visible:ring-4 focus-visible:ring-fb-blue/30 sm:aspect-[1.91/1]"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[#12385c] via-[#071727] to-[#020b15]" />
          <div
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(rgba(93,185,255,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(93,185,255,.18) 1px, transparent 1px)',
              backgroundSize: '28px 28px',
              maskImage: 'linear-gradient(to bottom right, black, transparent 72%)',
            }}
          />
          <div className="pointer-events-none absolute -right-12 -top-20 h-52 w-52 rounded-full border-[18px] border-sky-400/10" />
          <div className="pointer-events-none absolute -right-2 -top-8 h-32 w-32 rotate-45 border border-blue-300/15" />
          <div className="pointer-events-none absolute bottom-4 left-8 h-20 w-20 rounded-full bg-blue-500/10 blur-2xl" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-950/60 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-1000 group-hover:translate-x-[300%]" />

          {/* Conținutul Cardului (Datele Dinamice Suprapuse) */}
          <div className="absolute inset-0 flex flex-col justify-between p-5 font-sans tracking-wide text-white sm:p-5">
            
            {/* Header: Logo & Branding text */}
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <div className="text-amber-400 font-black tracking-tighter text-lg font-mono">BC</div>
                <div>
                  <h2 className="text-base font-black tracking-wider text-slate-100 uppercase leading-none sm:text-sm">BLUE CARD</h2>
                  <p className="mt-0.5 text-[9px] text-slate-300 font-light sm:text-[7px]">Profesionist Verificat în Construcții</p>
                </div>
              </div>
              {isAdmin && <span className="bg-red-500/20 text-red-400 text-[7px] font-mono px-1.5 py-0.5 rounded border border-red-500/30">ADMIN</span>}
            </div>

            {/* Secțiunea Centrală: Datele de Identificare */}
            <div className="space-y-1 my-auto">
              <div className="text-xs font-medium uppercase text-slate-100 sm:text-xs">
                <span className="block text-[10px] font-light text-slate-300 sm:text-[9px]">NUME:</span> {displayName}
              </div>
              <div className="text-[10px] font-medium text-slate-200 sm:text-[10px]">
                <span className="block text-[9px] font-light text-slate-300 sm:text-[8px]">STATUT:</span>{' '}
                {profile?.blue_card_active
                  ? 'BLUE CARD ACTIV'
                  : user
                    ? 'PROFIL ÎN VERIFICARE'
                    : 'MODEL DIGITAL — DATE DEMONSTRATIVE ABSENTE'}
              </div>
              <div className="truncate text-[10px] font-medium text-slate-200 sm:text-[10px]">
                <span className="block text-[9px] font-light text-slate-300 sm:text-[8px]">CALIFICĂRI:</span> {jobTitle}
              </div>
            </div>

            {/* Footer Card: ID, Valabilitate și QR Code în dreapta jos */}
            <div className="flex justify-between items-end pt-1 border-t border-white/5">
              <div className="space-y-0.5">
                <p className="text-[9px] font-light text-slate-300 sm:text-[8px]">ID PROFIL / VALABILITATE</p>
                <p className="font-mono text-[10px] font-bold text-blue-300">{subCode} <span className="ml-2 font-sans text-slate-200">VALABILITATE CONFORM CONTULUI</span></p>
              </div>
              <div className="bg-white/90 p-1 rounded-md shadow-inner border border-white/20 transition-colors group-hover:bg-white">
                <QrCode className="w-7 h-7 text-slate-900" />
              </div>
            </div>
          </div>
        </Link>

        {/* Caseta Premium Expandabilă cu Scris Galben */}
        <div onClick={() => setExpanded(!expanded)} className="bg-gradient-to-r from-slate-950 to-indigo-950 border border-slate-800 rounded-xl p-3.5 text-left cursor-pointer transition-all hover:border-slate-700 relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-blue-600 text-[8px] uppercase font-black tracking-wider px-2.5 py-0.5 rounded-bl-md text-white">Verificat</div>
          <div className="flex justify-between items-center">
            <div>
              <span className="text-[8px] uppercase font-bold text-blue-400 font-mono tracking-wider">Acces rapid</span>
              <h3 className="text-xs font-black text-white" style={times}>Blue Card</h3>
            </div>
            <div className={`text-slate-400 bg-slate-900/80 p-0.5 rounded border border-slate-800 transition-transform ${expanded ? 'rotate-180' : ''}`}><ChevronDown className="w-3.5 h-3.5" /></div>
          </div>
          {expanded && (
              <div className="mt-2.5 pt-2.5 border-t border-slate-800/80 grid grid-cols-2 gap-1.5 text-center text-[9px] font-bold font-sans">
                <Link to="/nordisk" className="bg-[#FFD700] text-[#0c2142] py-2 rounded-lg flex items-center justify-center gap-1"><Briefcase className="w-3 h-3" /> Construiește</Link>
                <Link to="/membri" className="bg-slate-900 border border-slate-800 py-2 rounded-lg flex items-center justify-center gap-1 text-slate-200"><Compass className="w-3 h-3 text-blue-400" /> Caută Membri</Link>
                <Link to="/solicita" className="bg-blue-600 py-2 rounded-lg flex items-center justify-center gap-1 text-white shadow"><Award className="w-3 h-3" /> Solicită Card</Link>
                <Link to="/feed" className="bg-slate-900 border border-slate-800 py-2 rounded-lg flex items-center justify-center gap-1 text-slate-200"><Rss className="w-3 h-3 text-blue-400" /> Feed Live</Link>
                <Link to="/cod-de-onoare" className="bg-slate-900 border border-slate-800 py-2 rounded-lg flex items-center justify-center gap-1 text-slate-200"><ShieldCheck className="w-3 h-3 text-emerald-400" /> Cod Onoare</Link>
                <Link to="/chestionare" className="bg-slate-900 border border-slate-800 py-2 rounded-lg flex items-center justify-center gap-1 text-slate-200"><BookOpen className="w-3 h-3 text-amber-400" /> Chestionare</Link>
                <Link to="/sindicat" className="bg-slate-900 border border-slate-800 py-2 rounded-lg flex items-center justify-center gap-1 text-slate-200"><Landmark className="w-3 h-3 text-orange-400" /> Sindicat</Link>
                {isAdmin && <Link to="/admin-secret-dashboard" className="col-span-2 bg-red-500/10 text-red-400 py-1.5 rounded-lg border border-red-500/20">Panou Admin</Link>}
              </div>
          )}
        </div>

        {/* Recomandări Orizontale */}
        <div className="space-y-1.5 pt-0.5">
          <p className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-300"><Users className="w-3.5 h-3.5" /> Recomandări de astăzi</p>
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none snap-x">
            {recommendations.length === 0 ? (
              <p className="w-full py-2 text-center text-[9px] text-slate-500">
                Se caută cele mai noi profile publice...
              </p>
            ) : recommendations.map((recommended) => {
                const initials = recommended.full_name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part.charAt(0))
                  .join('')
                  .toUpperCase();
                const label = recommended.profession
                  || (recommended.account_category === 'company' ? 'Firmă de construcții' : 'Membru comunitate');

                return (
                  <Link
                    key={recommended.user_id}
                    to={`/profil/${recommended.slug}?preview=1`}
                    aria-label={`Vezi profilul lui ${recommended.full_name}`}
                    className="w-24 shrink-0 snap-start rounded-xl border border-slate-900/80 bg-slate-900/40 p-2 text-center transition hover:-translate-y-0.5 hover:border-blue-500/30 hover:bg-slate-900/70"
                  >
                    {recommended.avatar_url ? (
                      <img
                        src={recommended.avatar_url}
                        alt=""
                        width={24}
                        height={24}
                        loading="lazy"
                        decoding="async"
                        className="mx-auto h-6 w-6 rounded-full border border-blue-500/30 object-cover"
                      />
                    ) : (
                      <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full border border-blue-500/20 bg-blue-600/10 text-[8px] font-bold text-blue-400">
                        {initials}
                      </span>
                    )}
                    <span className="mt-1 block truncate text-[10px] font-medium text-slate-100">
                      {recommended.full_name}
                    </span>
                    <span className="block truncate text-[9px] text-slate-300">{label}</span>
                  </Link>
                );
              })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-center gap-3 pt-1 text-center text-[12px] font-normal text-fb-text-sec">
          <span>Confidențialitate</span><span>·</span><span>Termeni</span><span>·</span><span>Blue Card © 2026</span>
        </div>
      </div>

        <aside className="hidden lg:block">
          <div className="rounded-lg bg-fb-card p-5 text-left shadow-sm xl:p-7">
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">
              <ShieldCheck className="h-4 w-4" /> Despre Blue Card
            </span>
            <h2 className="mt-4 text-2xl font-semibold leading-tight text-fb-text-main xl:text-3xl" style={times}>
              O platformă dedicată profesioniștilor
            </h2>
            <div className="mt-5 space-y-4 text-[15px] leading-normal text-fb-text-sec">
              <p>Aceasta este o platformă dedicată profesioniștilor.</p>
              <p>
                Verificarea se face de către comunitate prin aprecieri, comentarii și recenzii,
                cât și de operatori umani acolo unde este cazul.
              </p>
              <p>
                Înainte de a decide să vă faceți un profil, consultați{' '}
                <Link to="/termeni-si-conditii" className="font-semibold text-blue-300 underline underline-offset-4 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
                  regulamentele aplicației
                </Link>.
              </p>
              <p>Vă mulțumim!</p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
