import { Star } from 'lucide-react';
import type { ReviewSort, ReviewStarFilter } from '@/lib/reviews';

interface ReviewListControlsProps {
  starFilter: ReviewStarFilter;
  onStarFilterChange: (value: ReviewStarFilter) => void;
  sort: ReviewSort;
  onSortChange: (value: ReviewSort) => void;
  countsByStars: Record<1 | 2 | 3 | 4 | 5, number>;
  total: number;
}

const STAR_OPTIONS: (1 | 2 | 3 | 4 | 5)[] = [5, 4, 3, 2, 1];

const SORT_OPTIONS: { value: ReviewSort; label: string }[] = [
  { value: 'newest', label: 'Cele mai noi' },
  { value: 'oldest', label: 'Cele mai vechi' },
  { value: 'highest', label: 'Cele mai bune' },
  { value: 'lowest', label: 'Cele mai slabe' },
];

export default function ReviewListControls({
  starFilter,
  onStarFilterChange,
  sort,
  onSortChange,
  countsByStars,
  total,
}: ReviewListControlsProps) {
  const chipClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-700/20 ${
      active
        ? 'border-brand-700 bg-brand-700 text-white'
        : 'border-slate-300 bg-white text-slate-700 hover:border-brand-700 hover:text-brand-700'
    }`;

  return (
    <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrează după numărul de stele">
        <button type="button" onClick={() => onStarFilterChange('all')} aria-pressed={starFilter === 'all'} className={chipClass(starFilter === 'all')}>
          Toate ({total})
        </button>
        {STAR_OPTIONS.map((stars) => (
          <button
            key={stars}
            type="button"
            onClick={() => onStarFilterChange(stars)}
            aria-pressed={starFilter === stars}
            className={chipClass(starFilter === stars)}
          >
            {stars}
            <Star className="h-3.5 w-3.5 fill-current" />
            <span className="font-normal opacity-80">({countsByStars[stars]})</span>
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        Sortare
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as ReviewSort)}
          className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 transition-colors hover:border-brand-700 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
