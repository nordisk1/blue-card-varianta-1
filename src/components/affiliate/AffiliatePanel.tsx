import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Copy,
  Check,
  Loader2,
  Gift,
  TrendingUp,
  Sparkles,
  AlertCircle,
  Users,
} from 'lucide-react';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';

interface AffiliateAccount {
  affiliate_points: number;
  referred_by_referral_code: string | null;
  referred_by_user_id: string | null;
}

interface AffiliateTransaction {
  id: string;
  delta: number;
  balance_after: number;
  reason: string;
  reference_user_id: string | null;
  marketplace_item_id: string | null;
  stripe_subscription_id: string | null;
  note: string | null;
  created_at: string;
}

interface PointsMarketplaceItem {
  id: string;
  title: string;
  description: string | null;
  points_cost: number;
  image_path: string | null;
  stock: number | null;
  active: boolean;
}

const REASON_LABELS: Record<string, string> = {
  referral_blue_card: 'Recompensă afiliere Blue Card',
  referral_unionist: 'Recompensă afiliere Sindicat Virtual',
  referral_company: 'Recompensă afiliere Cont firmă',
  referral_company_marketplace: 'Recompensă afiliere Marketplace firmă',
  referral_marketplace_access: 'Recompensă afiliere Acces Marketplace',
  community_question_created: 'Întrebare publicată',
  community_answer_accepted: 'Răspuns acceptat',
  points_transfer_sent: 'Puncte trimise',
  points_transfer_received: 'Puncte primite',
  claim: 'Revendicare recompensă',
  admin_adjustment: 'Ajustare manuală administrator',
};

const REWARD_RATES = [
  { plan: 'Blue Card (abonament client)', points: 100 },
  { plan: 'Sindicat Virtual', points: 150 },
  { plan: 'Cont firmă', points: 10 },
  { plan: 'Marketplace firmă', points: 25 },
  { plan: 'Acces Marketplace', points: 20 },
  { plan: 'Publicare întrebare în comunitate', points: 10 },
  { plan: 'Răspuns acceptat în comunitate', points: 50 },
];

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('ro-RO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function AffiliatePanel() {
  const { user, profile } = useAuth();

  const [account, setAccount] = useState<AffiliateAccount | null>(null);
  const [transactions, setTransactions] = useState<AffiliateTransaction[]>([]);
  const [items, setItems] = useState<PointsMarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claimingItemId, setClaimingItemId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const [recipientCode, setRecipientCode] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferring, setTransferring] = useState(false);

  const referralCode = profile?.referral_code ?? null;
  const referralLink = useMemo(
    () => (referralCode && typeof window !== 'undefined' ? `${window.location.origin}/?ref=${referralCode}` : null),
    [referralCode],
  );

  const claimedItemIds = useMemo(
    () =>
      new Set(
        transactions
          .filter((transaction) => transaction.reason === 'claim' && transaction.marketplace_item_id)
          .map((transaction) => transaction.marketplace_item_id as string),
      ),
    [transactions],
  );

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);

    try {
      const [accountRes, transactionsRes, itemsRes] = await Promise.all([
        supabase
          .from('affiliate_accounts')
          .select('affiliate_points, referred_by_referral_code, referred_by_user_id')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('affiliate_transactions')
          .select(
            'id, delta, balance_after, reason, reference_user_id, marketplace_item_id, stripe_subscription_id, note, created_at',
          )
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('points_marketplace_items')
          .select('id, title, description, points_cost, image_path, stock, active')
          .eq('active', true)
          .order('created_at', { ascending: false }),
      ]);

      if (accountRes.error) throw new Error(`Sold: ${accountRes.error.message}`);
      if (transactionsRes.error) throw new Error(`Istoric: ${transactionsRes.error.message}`);
      if (itemsRes.error) throw new Error(`Recompense: ${itemsRes.error.message}`);

      setAccount(accountRes.data as AffiliateAccount | null);
      setTransactions((transactionsRes.data as AffiliateTransaction[]) ?? []);
      setItems((itemsRes.data as PointsMarketplaceItem[]) ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Datele de afiliere nu au putut fi încărcate.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCopy = async (value: string, kind: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setBanner({ type: 'error', text: 'Copierea a eșuat. Copiază manual.' });
    }
  };

  const handleClaim = async (item: PointsMarketplaceItem) => {
    if (claimingItemId || claimedItemIds.has(item.id)) return;
    setClaimingItemId(item.id);
    setBanner(null);
    try {
      const { error: rpcError } = await supabase.rpc('claim_points_marketplace_item', {
        p_item_id: item.id,
      });
      if (rpcError) throw rpcError;
      setBanner({
        type: 'success',
        text: `"${item.title}" a fost revendicat pentru ${item.points_cost} puncte.`,
      });
      await loadData();
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Revendicarea a eșuat.';
      const text =
        raw.includes('out of stock') ? 'Recompensa nu mai este pe stoc.'
        : raw.includes('Insufficient points') ? 'Nu ai suficiente puncte pentru această recompensă.'
        : raw.includes('already claimed') ? 'Ai revendicat deja această recompensă.'
        : raw.includes('not available') ? 'Recompensa nu este disponibilă momentan.'
        : raw.includes('not found') ? 'Recompensa nu a fost găsită.'
        : raw.includes('Authentication required') ? 'Trebuie să fii autentificat.'
        : raw;
      setBanner({ type: 'error', text });
    } finally {
      setClaimingItemId(null);
    }
  };

  const handleTransfer = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = Number(transferAmount);
    if (!Number.isInteger(amount) || amount <= 0) {
      setBanner({ type: 'error', text: 'Introdu un număr întreg pozitiv de puncte.' });
      return;
    }

    setTransferring(true);
    setBanner(null);
    try {
      const { data, error } = await supabase.rpc('transfer_affiliate_points', {
        p_recipient_referral_code: recipientCode.trim(),
        p_points: amount,
      });
      if (error) throw error;

      const remaining = Array.isArray(data) ? data[0]?.remaining_points : data?.remaining_points;
      setBanner({
        type: 'success',
        text: `Ai transferat ${amount} puncte către ${recipientCode.trim().toUpperCase()}.${typeof remaining === 'number' ? ` Sold rămas: ${remaining}.` : ''}`,
      });
      setRecipientCode('');
      setTransferAmount('');
      await loadData();
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Transferul nu a putut fi efectuat.';
      const text =
        raw.includes('Insufficient points') ? 'Nu ai suficiente puncte pentru acest transfer.'
        : raw.includes('Recipient not found') ? 'Codul destinatarului nu există.'
        : raw.includes('Cannot transfer points to yourself') ? 'Nu îți poți transfera puncte proprii.'
        : raw.includes('Authentication required') ? 'Trebuie să fii autentificat.'
        : raw;
      setBanner({ type: 'error', text });
    } finally {
      setTransferring(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 shadow-sm">
        <Loader2 className="h-7 w-7 animate-spin text-brand-700" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800 shadow-sm">
        <div className="flex items-start gap-2">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold">Datele de afiliere nu sunt disponibile</p>
            <p className="mt-1 text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-3 rounded-full border border-red-300 bg-white px-4 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              Reîncearcă
            </button>
          </div>
        </div>
      </div>
    );
  }

  const points = account?.affiliate_points ?? 0;

  return (
    <div className="space-y-6">
      {banner && (
        <div
          className={`flex items-start gap-2 rounded-2xl border p-4 text-sm font-semibold shadow-sm ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {banner.type === 'success' ? (
            <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          )}
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="ml-auto text-xs underline hover:no-underline"
          >
            Închide
          </button>
        </div>
      )}

      {/* Sold + cod de afiliat */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 bg-gradient-to-br from-brand-700 to-brand-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-100">
              <Award className="h-4 w-4" />
              Sold puncte de afiliere
            </p>
            <p className="mt-1 text-4xl font-bold tabular-nums">{points.toLocaleString('ro-RO')}</p>
          </div>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/15">
            <Sparkles className="h-7 w-7 text-gold-300" />
          </div>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Codul tău de afiliat</p>
            {referralCode ? (
              <div className="mt-2 flex items-center gap-2">
                <code className="rounded-lg bg-slate-100 px-3 py-2 font-mono text-lg font-bold tracking-widest text-slate-900">
                  {referralCode}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopy(referralCode, 'code')}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-brand-700 hover:text-brand-700"
                >
                  {copied === 'code' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  {copied === 'code' ? 'Copiat' : 'Copiază'}
                </button>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                Codul de afiliat apare după completarea profilului.
              </p>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Link de recomandare</p>
            {referralLink ? (
              <div className="mt-2 flex items-center gap-2">
                <input
                  readOnly
                  value={referralLink}
                  className="min-w-0 flex-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                  onFocus={(event) => event.currentTarget.select()}
                />
                <button
                  type="button"
                  onClick={() => void handleCopy(referralLink, 'link')}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-brand-700 hover:text-brand-700"
                >
                  {copied === 'link' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  {copied === 'link' ? 'Copiat' : 'Copiază'}
                </button>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Disponibil după completarea profilului.</p>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-6 py-3 text-xs text-slate-500">
          <Users className="mr-1.5 inline h-3.5 w-3.5" />
          Punctele se acumulează în sold, se pot transfera altor membri și se pot utiliza
          pentru recompensele de mai jos. Nu reprezintă aprecieri, stele sau bani.
        </div>
      </div>

      {/* Cum câștigi puncte */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <TrendingUp className="h-4 w-4 text-brand-700" />
          Cum câștigi puncte
        </h3>
        <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Activitate</th>
                <th className="px-4 py-2.5 text-right">Puncte acordate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {REWARD_RATES.map((rate) => (
                <tr key={rate.plan}>
                  <td className="px-4 py-2.5 text-slate-700">{rate.plan}</td>
                  <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-brand-700">
                    +{rate.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Recomandările se acordă o singură dată per abonament confirmat, întrebarea se
          premiază o singură dată la publicare, iar răspunsul numai după acceptare. Soldul
          rămâne valabil până când este folosit sau transferat.
        </p>
      </div>

      {/* Recompense */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Users className="h-4 w-4 text-brand-700" />
          Transfer puncte
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          Trimite puncte unui membru folosind codul său public de afiliere. Transferul
          este ireversibil și apare în istoricul ambilor membri.
        </p>
        <form onSubmit={handleTransfer} className="mt-4 grid gap-3 sm:grid-cols-[1fr_140px_auto]">
          <label className="text-xs font-semibold text-slate-600">
            Cod destinatar
            <input
              required
              value={recipientCode}
              onChange={(event) => setRecipientCode(event.target.value.toUpperCase())}
              maxLength={12}
              placeholder="Ex: A1B2C3D4"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm uppercase tracking-widest text-slate-900 outline-none focus:border-brand-700 focus:ring-4 focus:ring-brand-700/10"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Puncte
            <input
              required
              type="number"
              min={1}
              step={1}
              value={transferAmount}
              onChange={(event) => setTransferAmount(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-700 focus:ring-4 focus:ring-brand-700/10"
            />
          </label>
          <button
            type="submit"
            disabled={transferring || points <= 0}
            className="self-end rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {transferring ? 'Se transferă…' : 'Transferă'}
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Gift className="h-4 w-4 text-brand-700" />
          Recompense disponibile
        </h3>
        {items.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            Momentan nu există recompense în Marketplace-ul de puncte. Revino curând.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const claimed = claimedItemIds.has(item.id);
              const outOfStock = item.stock !== null && item.stock <= 0;
              const canAfford = points >= item.points_cost;
              const disabled = Boolean(claimingItemId) || claimed || outOfStock || !canAfford;
              return (
                <div
                  key={item.id}
                  className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  {item.description && (
                    <p className="mt-1 line-clamp-3 text-xs text-slate-500">{item.description}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-700">
                      <Award className="h-3.5 w-3.5" />
                      {item.points_cost} puncte
                    </span>
                    {item.stock !== null && (
                      <span className={outOfStock ? 'text-red-600' : ''}>
                        {outOfStock ? 'Stoc epuizat' : `Stoc: ${item.stock}`}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleClaim(item)}
                    disabled={disabled}
                    className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60"
                    style={{
                      backgroundColor: claimed ? '#dcfce7' : '#1d4ed8',
                      color: claimed ? '#166534' : '#ffffff',
                    }}
                  >
                    {claimingItemId === item.id ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Se procesează…
                      </>
                    ) : claimed ? (
                      <>
                        <Check className="h-4 w-4" />
                        Revendicat
                      </>
                    ) : (
                      <>
                        <Gift className="h-4 w-4" />
                        Revendică
                      </>
                    )}
                  </button>
                  {!canAfford && !claimed && !outOfStock && (
                    <p className="mt-1.5 text-center text-[11px] text-slate-400">
                      Ai nevoie de încă {item.points_cost - points} puncte
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Istoric puncte */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <TrendingUp className="h-4 w-4 text-brand-700" />
          Istoric puncte
        </h3>
        {transactions.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            Nu există încă mișcări de puncte. Când o recomandare achită un abonament, vei vedea aici recompensa.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {transactions.map((transaction) => {
              const positive = transaction.delta >= 0;
              return (
                <li key={transaction.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {REASON_LABELS[transaction.reason] ?? transaction.reason}
                    </p>
                    <p className="text-xs text-slate-400">
                      {formatDate(transaction.created_at)}
                      {transaction.note ? ` · ${transaction.note}` : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={`text-sm font-bold tabular-nums ${
                        positive ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {positive ? '+' : ''}
                      {transaction.delta}
                    </p>
                    <p className="text-[11px] text-slate-400">Sold: {transaction.balance_after}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
