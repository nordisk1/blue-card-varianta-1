import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Briefcase,
  ExternalLink,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import FormError from '@/components/admin/FormError';

interface Profile {
  user_id: string;
  full_name: string | null;
  profession: string | null;
  slug: string | null;
  account_category: 'company' | 'individual' | null;
  blue_card_active: boolean;
  affiliate_points: number;
  appreciation: number;
  created_at: string;
}

export default function ProfilesTable({ currentUserId }: { currentUserId?: string }) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({ total: 0, premium: 0, business: 0 });
  const [actingId, setActingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  const updateStats = useCallback((data: Profile[]) => {
    setStats({
      total: data.length,
      premium: data.filter((p) => p.blue_card_active).length,
      business: data.filter((p) => p.account_category === 'company').length,
    });
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [profileResult, pointsResult, appreciationResult] = await Promise.all([
      supabase
        .from('profiles')
        .select('user_id, full_name, profession, slug, account_category, blue_card_active, created_at')
        .order('created_at', { ascending: false }),
      supabase.from('affiliate_accounts').select('user_id, affiliate_points'),
      supabase.from('member_appreciation').select('user_id, total'),
    ]);

    if (!profileResult.error && profileResult.data) {
      const points = new Map(
        (pointsResult.data ?? []).map((row) => [row.user_id, Number(row.affiliate_points)]),
      );
      const appreciation = new Map(
        (appreciationResult.data ?? []).map((row) => [row.user_id, Number(row.total)]),
      );
      const mapped = (profileResult.data as Omit<Profile, 'affiliate_points' | 'appreciation'>[]).map(
        (profile) => ({
          ...profile,
          affiliate_points: points.get(profile.user_id) ?? 0,
          appreciation: appreciation.get(profile.user_id) ?? 0,
        }),
      );
      setProfiles(mapped);
      updateStats(mapped);
    } else {
      setActionError('Profilele nu au putut fi încărcate.');
    }
    setLoading(false);
  }, [updateStats]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  async function toggleBlueCard(profile: Profile) {
    const nextActive = !profile.blue_card_active;
    setActingId(profile.user_id);
    setActionError('');
    setActionNotice('');

    const { error } = await supabase.rpc('admin_set_blue_card', {
      p_user_id: profile.user_id,
      p_enabled: nextActive,
    });

    if (error) {
      setActionError(`Statusul Blue Card nu a putut fi actualizat: ${error.message}`);
      setActingId(null);
      return;
    }

    const updatedProfiles = profiles.map((p) =>
      p.user_id === profile.user_id ? { ...p, blue_card_active: nextActive } : p,
    );
    setProfiles(updatedProfiles);
    updateStats(updatedProfiles);
    setActionNotice(
      nextActive
        ? `Blue Card aprobat și activat pentru ${profile.full_name || 'utilizator'}.`
        : `Blue Card dezactivat pentru ${profile.full_name || 'utilizator'}.`,
    );
    setActingId(null);
  }

  async function adjustStats(
    profile: Profile,
    kind: 'points' | 'appreciation',
  ) {
    const label = kind === 'points' ? 'puncte' : 'aprecieri/steluțe';
    const entered = window.prompt(
      `Introdu modificarea de ${label} pentru ${profile.full_name || profile.user_id}. Folosește un număr negativ pentru scădere.`,
      kind === 'points' ? '100' : '1000',
    );
    if (entered === null) return;
    const delta = Number(entered.trim());
    if (!Number.isInteger(delta) || delta === 0) {
      setActionError('Modificarea trebuie să fie un număr întreg diferit de zero.');
      return;
    }
    const note = window.prompt('Motivul ajustării:', 'Ajustare aprobată de Super Administrator');
    if (!note?.trim()) return;

    setActingId(profile.user_id);
    setActionError('');
    setActionNotice('');
    const { data, error } = await supabase.rpc('admin_adjust_profile_stats', {
      p_user_id: profile.user_id,
      p_points_delta: kind === 'points' ? delta : 0,
      p_reputation_delta: kind === 'appreciation' ? delta : 0,
      p_note: note.trim(),
    });
    setActingId(null);

    if (error) {
      setActionError(error.message || 'Ajustarea nu a putut fi salvată.');
      return;
    }

    const result = Array.isArray(data) ? data[0] : data;
    setProfiles((current) =>
      current.map((item) =>
        item.user_id === profile.user_id
          ? {
              ...item,
              affiliate_points:
                typeof result?.points_balance === 'number'
                  ? result.points_balance
                  : item.affiliate_points,
              appreciation:
                kind === 'appreciation'
                  ? item.appreciation + delta
                  : item.appreciation,
            }
          : item,
      ),
    );
    setActionNotice(`Ajustarea de ${label} a fost salvată pentru ${profile.full_name || 'utilizator'}.`);
  }

  async function deleteAccount(profile: Profile) {
    if (profile.user_id === currentUserId) {
      setActionError('Nu îți poți șterge propriul cont de Master Administrator.');
      return;
    }
    const label = profile.full_name || profile.slug || profile.user_id;
    if (!window.confirm(`Sigur vrei să ștergi definitiv contul „${label}”? Toate datele asociate vor fi eliminate permanent.`)) {
      return;
    }

    setActingId(profile.user_id);
    setActionError('');
    setActionNotice('');

    const { error } = await supabase.rpc('admin_delete_user_account', {
      p_user_id: profile.user_id,
    });

    if (error) {
      setActionError(`Contul nu a putut fi șters: ${error.message}`);
      setActingId(null);
      return;
    }

    const updatedProfiles = profiles.filter((p) => p.user_id !== profile.user_id);
    setProfiles(updatedProfiles);
    updateStats(updatedProfiles);
    setActionNotice(`Contul „${label}” a fost șters definitiv.`);
    setActingId(null);
  }

  const filteredProfiles = profiles.filter((p) => {
    const name = p.full_name?.toLowerCase() || '';
    const slug = p.slug?.toLowerCase() || '';
    const term = searchTerm.toLowerCase();
    return name.includes(term) || slug.includes(term);
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
          <p className="text-slate-500 font-medium">Se încarcă baza de date Blue Card...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search & Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Caută utilizator după nume sau slug..."
            className="pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-4 focus:ring-brand-700/10 focus:border-brand-700 outline-none w-full shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex gap-4">
          <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-[10px] font-bold text-slate-500 uppercase">Total</p>
            <p className="text-lg font-bold text-slate-900">{stats.total}</p>
          </div>
          <div className="bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-100 shadow-sm">
            <p className="text-[10px] font-bold text-emerald-600 uppercase">Blue Card Activ</p>
            <p className="text-lg font-bold text-emerald-700">{stats.premium}</p>
          </div>
          <div className="bg-purple-50 px-4 py-2 rounded-xl border border-purple-100 shadow-sm">
            <p className="text-[10px] font-bold text-purple-600 uppercase">Business</p>
            <p className="text-lg font-bold text-purple-700">{stats.business}</p>
          </div>
        </div>
      </div>

      {actionError && <FormError message={actionError} />}
      {actionNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {actionNotice}
        </div>
      )}

      {/* Tabel Utilizatori */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200">
                <th className="p-4 text-xs font-bold uppercase text-slate-500 tracking-wider">Utilizator</th>
                <th className="p-4 text-xs font-bold uppercase text-slate-500 tracking-wider">Tip Cont</th>
                <th className="p-4 text-xs font-bold uppercase text-slate-500 tracking-wider">Status Blue Card</th>
                <th className="p-4 text-xs font-bold uppercase text-slate-500 tracking-wider">Activitate</th>
                <th className="p-4 text-xs font-bold uppercase text-slate-500 tracking-wider">Puncte / reputație</th>
                <th className="p-4 text-xs font-bold uppercase text-slate-500 tracking-wider text-right">Acțiuni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProfiles.map((profile) => (
                <tr key={profile.user_id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-brand-700 font-bold border border-slate-200">
                        {profile.full_name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{profile.full_name || 'Utilizator Fără Nume'}</p>
                        <p className="text-[10px] text-slate-500 font-mono">/bluecard/{profile.slug || 'fara-slug'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-brand-700">{profile.affiliate_points.toLocaleString('ro-RO')} pct</p>
                      <p className="text-slate-500">{profile.appreciation.toLocaleString('ro-RO')} aprecieri</p>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      profile.account_category === 'company' 
                        ? 'bg-purple-100 text-purple-700 border border-purple-200' 
                        : 'bg-blue-100 text-blue-700 border border-blue-200'
                    }`}>
                      {profile.account_category === 'company' ? 'COMPANIE' : 'INDIVIDUAL'}
                    </span>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      disabled={actingId === profile.user_id}
                      onClick={() => void toggleBlueCard(profile)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all border disabled:opacity-50 ${
                        profile.blue_card_active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100'
                      }`}
                    >
                      {actingId === profile.user_id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : profile.blue_card_active ? (
                        <CheckCircle2 size={14} />
                      ) : (
                        <ShieldCheck size={14} />
                      )}
                      <span className="text-xs font-bold">
                        {profile.blue_card_active ? 'Blue Card Activ' : 'Aprobă Blue Card'}
                      </span>
                    </button>
                  </td>
                  <td className="p-4">
                    <span className="flex items-center gap-1.5 text-slate-600 text-xs font-medium">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                      {profile.profession || (profile.account_category === 'company' ? 'Firmă construcții' : 'Nespecificat')}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {profile.slug ? (
                        <a
                          href={`/bluecard/${profile.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-slate-400 hover:text-brand-700 hover:bg-brand-50 rounded-lg transition-all"
                          title="Vezi profilul și cardul de printat"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      ) : (
                        <span title="Profil fără slug public" className="p-2 text-amber-400">
                          <AlertCircle className="w-4 h-4" />
                        </span>
                      )}
                      {profile.user_id !== currentUserId && (
                        <>
                          <button
                            type="button"
                            disabled={actingId === profile.user_id}
                            onClick={() => void adjustStats(profile, 'points')}
                            className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100 disabled:opacity-50"
                          >
                            Puncte
                          </button>
                          <button
                            type="button"
                            disabled={actingId === profile.user_id}
                            onClick={() => void adjustStats(profile, 'appreciation')}
                            className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                          >
                            Stele
                          </button>
                          <button
                            type="button"
                            disabled={actingId === profile.user_id}
                            onClick={() => void deleteAccount(profile)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                            title="Șterge definitiv contul"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Șterge
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredProfiles.length === 0 && (
          <div className="p-12 text-center text-slate-400 italic text-sm">
            Nu am găsit niciun utilizator care să corespundă căutării.
          </div>
        )}
      </div>
    </div>
  );
}
