import { useEffect, useMemo, useState } from 'react';
import { CreditCard, Loader2, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import FormError from '@/components/admin/FormError';

interface MemberProfile {
  user_id: string;
  full_name: string;
  county: string;
  account_category: string;
}

export default function MembersCard({
  allowedCounty,
  readOnly = false,
}: {
  allowedCounty?: string;
  readOnly?: boolean;
}) {
  const [profiles, setProfiles] = useState<MemberProfile[]>([]);
  const [memberIds, setMemberIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const profileRequest = allowedCounty
      ? supabase.rpc('get_regional_profiles')
      : supabase
          .from('profiles')
          .select('user_id, full_name, county, account_category')
          .order('full_name');

    Promise.all([
      profileRequest,
      readOnly
        ? Promise.resolve({ data: [], error: null })
        : supabase.from('blue_card_members').select('user_id'),
    ]).then(([profileRes, memberRes]) => {
      if (cancelled) return;
      if (profileRes.error || memberRes.error) {
        setError('Membrii nu au putut fi încărcați.');
      } else {
        setProfiles((profileRes.data ?? []) as MemberProfile[]);
        setMemberIds(new Set((memberRes.data ?? []).map((m) => m.user_id)));
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [allowedCounty, readOnly]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter((p) => p.full_name.toLowerCase().includes(q) || p.county.toLowerCase().includes(q));
  }, [profiles, query]);

  const toggleMembership = async (userId: string) => {
    setPendingId(userId);
    setError('');
    const isMember = memberIds.has(userId);
    const request = isMember
      ? supabase.from('blue_card_members').delete().eq('user_id', userId)
      : supabase.from('blue_card_members').insert({ user_id: userId });
    const { error: toggleError } = await request;

    if (toggleError) {
      setError('Modificarea nu a putut fi salvată. Încearcă din nou.');
    } else {
      setMemberIds((prev) => {
        const next = new Set(prev);
        if (isMember) next.delete(userId);
        else next.add(userId);
        return next;
      });
    }
    setPendingId(null);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <CreditCard className="h-5 w-5 text-brand-700" />
            Membri cu Blue Card
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {readOnly
              ? allowedCounty
                ? `Acces de citire pentru profilele din județul ${allowedCounty}.`
                : 'Acces de citire la profilele publice.'
              : 'Activează sau revocă Blue Card direct din lista membrilor.'}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Caută după nume sau județ"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
          />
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
          Se încarcă profilurile...
        </div>
      ) : filtered.length === 0 ? (
        <p className="mt-6 py-10 text-center text-sm text-slate-500">Nu există profiluri care să corespundă.</p>
      ) : (
        <ul className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {filtered.map((profile) => {
            const isMember = memberIds.has(profile.user_id);
            const busy = pendingId === profile.user_id;
            return (
              <li key={profile.user_id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{profile.full_name}</p>
                  <p className="text-sm text-slate-500">
                    {profile.county} · {profile.account_category === 'company' ? 'Firmă' : 'Persoană fizică'}
                  </p>
                </div>
                {!readOnly && <button
                  type="button"
                  onClick={() => void toggleMembership(profile.user_id)}
                  disabled={busy}
                  className={`inline-flex min-w-[9.5rem] items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all disabled:opacity-60 ${
                    isMember
                      ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-brand-700 text-white hover:bg-brand-800'
                  }`}
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isMember ? 'Membru activ · Revocă' : 'Acordă card'}
                </button>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
