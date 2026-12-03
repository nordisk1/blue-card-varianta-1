import { Star } from 'lucide-react';
import { getAppreciationTiers } from '@/lib/appreciation';

interface AppreciationBadgeProps {
  total: number;
  interactive?: boolean;
}

const BLUE_CARD_STAR_HREF = '/blue-card';

export default function AppreciationBadge({
  total,
  interactive = true,
}: AppreciationBadgeProps) {
  const { yellow, red, blue } = getAppreciationTiers(total);

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <span className="text-xs font-semibold text-slate-600">
        {total.toLocaleString('ro-RO')} {total === 1 ? 'apreciere' : 'aprecieri'}
      </span>
      {yellow > 0 && (
        <span className="inline-flex items-center" aria-label={`${yellow} stele galbene`}>
          {Array.from({ length: yellow }, (_, i) => (
            <Star key={`yellow-${i}`} className="h-3.5 w-3.5 fill-gold-400 text-gold-500" />
          ))}
        </span>
      )}
      {red > 0 && (
        <span className="inline-flex items-center" aria-label={`${red} stele roșii`}>
          {Array.from({ length: red }, (_, i) => (
            <Star key={`red-${i}`} className="h-3.5 w-3.5 fill-red-500 text-red-600" />
          ))}
        </span>
      )}
      <span
        className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 ${
          interactive ? 'group transition-colors hover:bg-sky-50' : ''
        }`}
      >
        <Star
          className={`h-5 w-5 ${
            interactive ? 'transition-transform group-hover:scale-110' : ''
          } ${
            blue ? 'fill-sky-400 text-sky-600' : 'text-slate-300'
          }`}
        />
        <span className={`text-[11px] font-bold ${blue ? 'text-sky-700' : 'text-slate-400 group-hover:text-sky-700'}`}>
          Blue Card
        </span>
        {interactive && (
          <a
            href={BLUE_CARD_STAR_HREF}
            title={blue ? 'Steaua Blue Card' : 'Obține steaua Blue Card'}
            className="sr-only focus:not-sr-only"
          >
            Află despre Blue Card
          </a>
        )}
      </span>
    </div>
  );
}
