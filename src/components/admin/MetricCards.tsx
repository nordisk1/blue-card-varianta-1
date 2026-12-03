import { useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Metrics {
  total: number;
  thisMonth: number;
  lastMonth: number;
}

type LoadStatus = 'loading' | 'ready' | 'error';

async function countRequests(from?: Date, to?: Date) {
  let query = supabase.from('blue_card_requests').select('id', { count: 'exact', head: true });
  if (from) query = query.gte('created_at', from.toISOString());
  if (to) query = query.lt('created_at', to.toISOString());
  const { count, error } = await query;
  if (error || count === null) throw new Error('count_failed');
  return count;
}

async function loadMetrics(): Promise<Metrics> {
  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const [total, thisMonth, lastMonth] = await Promise.all([
    countRequests(),
    countRequests(thisMonthStart),
    countRequests(lastMonthStart, thisMonthStart),
  ]);
  return { total, thisMonth, lastMonth };
}

function growthPercent({ thisMonth, lastMonth }: Metrics) {
  if (lastMonth === 0) return null;
  return Math.round(((thisMonth - lastMonth) / lastMonth) * 100);
}

function formatGrowth(metrics: Metrics) {
  const percent = growthPercent(metrics);
  if (percent === null) return '—';
  return `${percent >= 0 ? '+' : ''}${percent}%`;
}

export default function MetricCards() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [status, setStatus] = useState<LoadStatus>('loading');

  useEffect(() => {
    let cancelled = false;
    loadMetrics()
      .then((result) => {
        if (cancelled) return;
        setMetrics(result);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === 'error') {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
        <span>Indicatorii nu au putut fi încărcați. Reîncarcă pagina pentru a încerca din nou.</span>
      </div>
    );
  }

  const declining = metrics !== null && metrics.thisMonth < metrics.lastMonth;
  const GrowthIcon = declining ? TrendingDown : TrendingUp;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <MetricCard
        icon={<Users className="h-5 w-5 text-brand-700" />}
        label="Total cereri Blue Card"
        value={metrics ? metrics.total.toLocaleString('ro-RO') : null}
        footnote={metrics ? `${metrics.thisMonth} în luna curentă` : 'Se încarcă...'}
      />
      <MetricCard
        icon={<GrowthIcon className="h-5 w-5 text-brand-700" />}
        label="Creștere lunară"
        value={metrics ? formatGrowth(metrics) : null}
        footnote={metrics ? `${metrics.thisMonth} în luna curentă, ${metrics.lastMonth} în luna trecută` : 'Se încarcă...'}
      />
    </div>
  );
}

interface MetricCardProps {
  icon: ReactNode;
  label: string;
  value: string | null;
  footnote: string;
}

function MetricCard({ icon, label, value, footnote }: MetricCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50">{icon}</div>
        <p className="text-sm font-semibold text-slate-600">{label}</p>
      </div>
      <p className="mt-4 text-3xl font-bold leading-[1.2] text-slate-900">{value ?? '—'}</p>
      <p className="mt-2 text-sm text-slate-600">{footnote}</p>
    </div>
  );
}
