import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Search, Shield, ShieldCheck, UserRoundCog } from 'lucide-react';
import { counties } from '@/data/counties';
import { supabase } from '@/lib/supabase';
import FormError from '@/components/admin/FormError';

interface AccessAssignment {
  user_id: string;
  email: string | null;
  full_name: string | null;
  county: string | null;
  account_category: string | null;
  is_admin: boolean;
  is_secondary_admin: boolean;
  is_moderator: boolean;
  representative_county: string | null;
  is_blue_card_member: boolean;
}

export default function UserAccessCard({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<AccessAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedCounties, setSelectedCounties] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: loadError } = await supabase.rpc('get_user_access_assignments');
      if (loadError) {
        setError('Utilizatorii și permisiunile nu au putut fi încărcate. Verifică dacă migrația rolurilor a fost aplicată.');
        return;
      }

      const assignments = (data ?? []) as AccessAssignment[];
      setUsers(assignments);
      setSelectedCounties((previous) => {
        const next = { ...previous };
        for (const user of assignments) {
          next[user.user_id] = user.representative_county ?? user.county ?? next[user.user_id] ?? counties[0];
        }
        return next;
      });
    } catch {
      setError('Utilizatorii și permisiunile nu au putut fi încărcate. Verifică dacă migrația rolurilor a fost aplicată.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('ro-RO');
    if (!term) return users;
    return users.filter((user) =>
      [user.full_name, user.email, user.county].some((value) =>
        value?.toLocaleLowerCase('ro-RO').includes(term),
      ),
    );
  }, [query, users]);

  const setRole = async (
    user: AccessAssignment,
    role: 'administrator_secondary' | 'moderator' | 'regional_representative',
    enabled: boolean,
    county?: string,
  ) => {
    const key = `${user.user_id}:${role}`;
    if (role === 'administrator_secondary') {
      const action = enabled ? 'Acorzi acces de administrator secundar' : 'Revoci accesul de administrator secundar';
      if (!window.confirm(`${action} pentru ${user.full_name || user.email || 'acest utilizator'}?`)) return;
    }

    setPendingKey(key);
    setError('');
    try {
      const { error: saveError } = await supabase.rpc('set_user_access_role', {
        p_user_id: user.user_id,
        p_role: role,
        p_enabled: enabled,
        p_county: county ?? null,
      });
      if (saveError) {
        setError(saveError.message || 'Permisiunea nu a putut fi salvată.');
        return;
      }
      await loadUsers();
    } catch {
      setError('Permisiunea nu a putut fi salvată. Verifică conexiunea și încearcă din nou.');
    } finally {
      setPendingKey(null);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <UserRoundCog className="h-5 w-5 text-brand-700" />
            Utilizatori și permisiuni
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
            Acordă acces de administrator, moderator sau reprezentant pentru un județ. Administratorii pot vedea și
            modifica toate permisiunile.
          </p>
        </div>
        <label className="relative w-full sm:w-80">
          <span className="sr-only">Caută utilizator</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Caută după nume, email sau județ"
            className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
          />
        </label>
      </div>

      <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-indigo-700 mt-0.5 shrink-0" />
          <div className="text-xs text-indigo-900 leading-relaxed">
            <p className="font-bold mb-1">Gestiune Roluri &amp; Delegare Acces Tabel Simplu:</p>
            <ul className="list-disc list-inside space-y-1 text-indigo-800">
              <li><strong>Administrator secundar</strong>: Poate vedea membrii și modera raportări, fără a acorda Blue Card, puncte, stele, roluri sau a șterge conturi.</li>
              <li><strong>Moderator</strong>: Doar moderarea conținutului raportat.</li>
              <li><strong>Reprezentant regional</strong>: Doar vizualizarea membrilor din județul atribuit.</li>
            </ul>
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-4">
          <FormError message={error} />
        </div>
      )}

      {loading ? (
        <div className="mt-6 flex items-center justify-center gap-3 py-10 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
          Se încarcă utilizatorii...
        </div>
      ) : filteredUsers.length === 0 ? (
        <p className="mt-6 py-10 text-center text-sm text-slate-500">Nu există utilizatori care să corespundă.</p>
      ) : (
        <ul className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {filteredUsers.map((user) => {
            const isSelf = user.user_id === currentUserId;
            const roleLoading = (role: string) => pendingKey === `${user.user_id}:${role}`;
            const selectedCounty = selectedCounties[user.user_id] ?? user.county ?? counties[0];

            return (
              <li key={user.user_id} className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{user.full_name || 'Profil necompletat'}</p>
                    <p className="mt-1 break-all text-sm text-slate-600">{user.email || 'Fără email'}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {user.county || 'Județ nespecificat'}
                      {user.account_category ? ` · ${user.account_category === 'company' ? 'Firmă' : 'Persoană fizică'}` : ''}
                      {isSelf ? ' · contul tău' : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {user.is_blue_card_member && (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                        Membru Blue Card
                      </span>
                    )}
                    {user.is_admin && (
                      <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
                        Super Administrator
                      </span>
                    )}
                    {user.is_secondary_admin && (
                      <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800">
                        Administrator secundar
                      </span>
                    )}
                    {user.is_moderator && (
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                        Moderator
                      </span>
                    )}
                    {user.representative_county && (
                      <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">
                        Reprezentant · {user.representative_county}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => void setRole(user, 'administrator_secondary', !user.is_secondary_admin)}
                    disabled={roleLoading('administrator_secondary') || isSelf}
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                      user.is_secondary_admin
                        ? 'border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                        : 'border border-slate-300 text-slate-700 hover:border-indigo-300 hover:text-indigo-800'
                    }`}
                  >
                    {roleLoading('administrator_secondary') ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    {user.is_secondary_admin ? 'Revocă admin secundar' : 'Acordă admin secundar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void setRole(user, 'moderator', !user.is_moderator)}
                    disabled={roleLoading('moderator')}
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold disabled:opacity-50 ${
                      user.is_moderator
                        ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                        : 'border border-slate-300 text-slate-700 hover:border-amber-300 hover:text-amber-800'
                    }`}
                  >
                    {roleLoading('moderator') ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
                    {user.is_moderator ? 'Revocă moderator' : 'Acordă moderator'}
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor={`county-${user.user_id}`}>Județ reprezentant</label>
                    <select
                      id={`county-${user.user_id}`}
                      value={selectedCounty}
                      onChange={(event) =>
                        setSelectedCounties((previous) => ({ ...previous, [user.user_id]: event.target.value }))
                      }
                      className="rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 focus:border-brand-700 focus:outline-none"
                    >
                      {counties.map((county) => <option key={county} value={county}>{county}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={() => void setRole(user, 'regional_representative', true, selectedCounty)}
                      disabled={roleLoading('regional_representative')}
                      className="rounded-full border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-50"
                    >
                      {roleLoading('regional_representative') ? 'Se salvează...' : user.representative_county ? 'Setează județ' : 'Acordă reprezentant'}
                    </button>
                    {user.representative_county && (
                      <button
                        type="button"
                        onClick={() => void setRole(user, 'regional_representative', false)}
                        disabled={roleLoading('regional_representative')}
                        className="rounded-full border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-red-300 hover:text-red-700 disabled:opacity-50"
                      >
                        Revocă reprezentant
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
