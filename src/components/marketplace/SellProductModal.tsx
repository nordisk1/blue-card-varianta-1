import { useEffect, useState } from 'react';
import { Check, Loader2, Search, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/use-auth';
import { formatPrice, type MarketplaceProduct } from '@/types/marketplace';
import FormError from '@/components/admin/FormError';

interface SellProductModalProps {
  product: MarketplaceProduct;
  onClose: () => void;
  onSold: () => void;
}

interface BuyerOption {
  user_id: string;
  full_name: string;
  county: string;
}

export default function SellProductModal({ product, onClose, onSold }: SellProductModalProps) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BuyerOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<BuyerOption | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const cleanQuery = query.replace(/[%_\\]/g, '').trim();

  useEffect(() => {
    if (cleanQuery.length < 2 || !user) {
      setResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      const { data, error: searchError } = await supabase
        .from('profiles')
        .select('user_id, full_name, county')
        .ilike('full_name', `%${cleanQuery}%`)
        .eq('account_category', 'individual')
        .neq('user_id', user.id)
        .limit(8);
      if (cancelled) return;
      if (searchError) {
        setError('Căutarea nu a reușit. Încearcă din nou.');
        setResults([]);
      } else {
        setError('');
        setResults((data ?? []) as BuyerOption[]);
      }
      setSearching(false);
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cleanQuery, user]);

  const confirmSale = async () => {
    if (!user || !selected) return;
    setSubmitting(true);
    setError('');
    const { error: insertError } = await supabase.from('marketplace_sales').insert({
      product_id: product.id,
      seller_id: user.id,
      buyer_id: selected.user_id,
      price: product.price,
    });

    if (insertError) {
      setSubmitting(false);
      setError(
        insertError.code === '23505'
          ? 'Acest anunț are deja o vânzare înregistrată.'
          : 'Vânzarea nu a putut fi înregistrată. Încearcă din nou.',
      );
      return;
    }

    setSubmitting(false);
    onSold();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={() => !submitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Marchează ca vândut"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Vânzare confirmată</p>
            <h2 className="text-xl font-bold leading-[1.2] text-slate-900">Marchează ca vândut</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Închide"
            className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-6">
          <p className="text-sm leading-relaxed text-slate-600">
            <span className="font-semibold text-slate-900">{product.title}</span> · {formatPrice(product.price)}
          </p>

          <label className="block text-sm font-semibold text-slate-800">
            Cumpărător
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelected(null);
                }}
                placeholder="Caută după numele membrului (minim 2 litere)"
                className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
              />
            </div>
          </label>

          {searching && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Se caută...
            </div>
          )}

          {!searching && cleanQuery.length >= 2 && results.length === 0 && !error && (
            <p className="text-sm text-slate-500">Nu am găsit niciun membru cu acest nume.</p>
          )}

          {results.length > 0 && (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
              {results.map((option) => {
                const isSelected = selected?.user_id === option.user_id;
                return (
                  <li key={option.user_id}>
                    <button
                      type="button"
                      onClick={() => setSelected(option)}
                      aria-pressed={isSelected}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                        isSelected ? 'bg-brand-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span>
                        <span className="block font-semibold text-slate-900">{option.full_name}</span>
                        <span className="block text-xs text-slate-500">{option.county}</span>
                      </span>
                      {isSelected && <Check className="h-5 w-5 text-brand-700" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {error && <FormError message={error} />}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 disabled:opacity-50"
            >
              Anulează
            </button>
            <button
              type="button"
              onClick={() => void confirmSale()}
              disabled={!selected || submitting}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Se salvează...' : 'Confirmă vânzarea'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
