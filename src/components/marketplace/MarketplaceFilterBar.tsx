import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { EMPTY_FILTERS, type MarketplaceFilters } from '@/lib/marketplace-filters';
import { PRODUCT_CATEGORIES, PRODUCT_CATEGORY_LABELS } from '@/types/marketplace';

interface MarketplaceFilterBarProps {
  filters: MarketplaceFilters;
  cities: string[];
  resultCount: number;
  totalCount: number;
  onChange: (next: MarketplaceFilters) => void;
}

const inputClass =
  'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15';

export default function MarketplaceFilterBar({
  filters,
  cities,
  resultCount,
  totalCount,
  onChange,
}: MarketplaceFilterBarProps) {
  const isFiltered =
    filters.minPrice !== '' || filters.maxPrice !== '' || filters.city !== '' || filters.category !== '';

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div role="group" aria-label="Categorie" className="flex flex-wrap gap-2">
        {[{ value: '', label: 'Toate' }, ...PRODUCT_CATEGORIES.map((c) => ({ value: c, label: PRODUCT_CATEGORY_LABELS[c] }))].map(
          (option) => {
            const active = filters.category === option.value;
            return (
              <button
                key={option.value || 'all'}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...filters, category: option.value })}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-brand-700 text-white shadow-md'
                    : 'border border-slate-300 bg-white text-slate-700 hover:border-brand-700 hover:text-brand-700'
                }`}
              >
                {option.label}
              </button>
            );
          },
        )}
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-[1fr_1fr_1.4fr_auto] md:items-end">
        <label className="block text-sm font-semibold text-slate-800">
          Preț minim (RON)
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="1"
            value={filters.minPrice}
            onChange={(e) => onChange({ ...filters, minPrice: e.target.value })}
            placeholder="0"
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-semibold text-slate-800">
          Preț maxim (RON)
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="1"
            value={filters.maxPrice}
            onChange={(e) => onChange({ ...filters, maxPrice: e.target.value })}
            placeholder="Fără limită"
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-semibold text-slate-800">
          Oraș
          <select
            value={filters.city}
            onChange={(e) => onChange({ ...filters, city: e.target.value })}
            className={inputClass}
          >
            <option value="">Toate orașele</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => onChange(EMPTY_FILTERS)}
          disabled={!isFiltered}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-brand-700 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          Resetează
        </button>
      </div>
      <p className="mt-4 flex items-center gap-2 text-sm text-slate-600">
        <SlidersHorizontal className="h-4 w-4 text-slate-400" />
        {isFiltered
          ? `${resultCount} din ${totalCount} anunțuri corespund filtrelor`
          : `${totalCount} anunțuri disponibile`}
      </p>
    </section>
  );
}
