import { useEffect, useState } from 'react';
import { Check, Gift, Loader2, Pencil, PlusCircle, RefreshCw, Trash2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/use-auth';

interface PointsItem {
  id: string;
  title: string;
  description: string | null;
  points_cost: number;
  image_path: string | null;
  stock: number | null;
  active: boolean;
  created_at: string;
}

type FormState = {
  id: string | null;
  title: string;
  description: string;
  points_cost: string;
  stock: string;
  active: boolean;
};

const EMPTY_FORM: FormState = {
  id: null,
  title: '',
  description: '',
  points_cost: '',
  stock: '',
  active: true,
};

export default function PointsMarketplaceCard() {
  const { user } = useAuth();
  const [items, setItems] = useState<PointsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadItems = async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: loadError } = await supabase
        .from('points_marketplace_items')
        .select('id, title, description, points_cost, image_path, stock, active, created_at')
        .order('created_at', { ascending: false });
      if (loadError) throw loadError;
      setItems((data as PointsItem[]) ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recompensele nu au putut fi încărcate.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, []);

  const resetForm = () => setForm(EMPTY_FORM);

  const editItem = (item: PointsItem) => {
    setForm({
      id: item.id,
      title: item.title,
      description: item.description ?? '',
      points_cost: String(item.points_cost),
      stock: item.stock === null ? '' : String(item.stock),
      active: item.active,
    });
    setSuccess('');
    setError('');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const title = form.title.trim();
    if (title.length < 3 || title.length > 150) {
      setError('Titlul trebuie să aibă între 3 și 150 de caractere.');
      return;
    }
    const pointsCost = Number(form.points_cost);
    if (!Number.isInteger(pointsCost) || pointsCost <= 0) {
      setError('Costul în puncte trebuie să fie un număr întreg pozitiv.');
      return;
    }
    const stockRaw = form.stock.trim();
    const stock = stockRaw === '' ? null : Number(stockRaw);
    if (stock !== null && (!Number.isInteger(stock) || stock < 0)) {
      setError('Stocul trebuie să fie un număr întreg pozitiv sau gol (nelimitat).');
      return;
    }
    if (form.description.length > 2000) {
      setError('Descrierea nu poate depăși 2000 de caractere.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        description: form.description.trim() || null,
        points_cost: pointsCost,
        stock,
        active: form.active,
        created_by_admin: user?.id ?? null,
      };

      if (form.id) {
        const { error: updateError } = await supabase
          .from('points_marketplace_items')
          .update(payload)
          .eq('id', form.id);
        if (updateError) throw updateError;
        setSuccess('Recompensa a fost actualizată.');
      } else {
        const { error: insertError } = await supabase.from('points_marketplace_items').insert(payload);
        if (insertError) throw insertError;
        setSuccess('Recompensa a fost adăugată.');
      }
      resetForm();
      await loadItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Salvarea a eșuat. Verifică permisiunile de administrator.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: PointsItem) => {
    setActingId(item.id);
    try {
      const { error: updateError } = await supabase
        .from('points_marketplace_items')
        .update({ active: !item.active })
        .eq('id', item.id);
      if (updateError) throw updateError;
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, active: !i.active } : i)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Comutarea stării a eșuat.');
    } finally {
      setActingId(null);
    }
  };

  const handleDelete = async (item: PointsItem) => {
    if (!confirm(`Sigur ștergi recompensa „${item.title}"?`)) return;
    setActingId(item.id);
    try {
      const { error: deleteError } = await supabase.from('points_marketplace_items').delete().eq('id', item.id);
      if (deleteError) throw deleteError;
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      if (form.id === item.id) resetForm();
      setSuccess('Recompensa a fost ștearsă.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ștergerea a eșuat.');
    } finally {
      setActingId(null);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20';

  return (
    <div className="space-y-6">
      {/* Add / edit form */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Gift className="h-5 w-5 text-brand-700" />
            {form.id ? 'Editează recompensa' : 'Adaugă recompensă nouă'}
          </h2>
          <div className="flex items-center gap-2">
            {form.id && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <X className="h-3.5 w-3.5" /> Renunță la editare
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadItems()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Reîncarcă
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
            {success}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-800">
              Titlu <span className="text-red-500">*</span>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className={inputClass}
                placeholder="ex: T_freze Bosch GSR 12V"
                required
              />
            </label>
            <label className="block text-sm font-semibold text-slate-800">
              Cost în puncte <span className="text-red-500">*</span>
              <input
                type="number"
                min="1"
                step="1"
                value={form.points_cost}
                onChange={(e) => setForm((f) => ({ ...f, points_cost: e.target.value }))}
                className={inputClass}
                placeholder="ex: 500"
                required
              />
            </label>
          </div>

          <label className="block text-sm font-semibold text-slate-800">
            Descriere (opțional)
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className={inputClass}
              placeholder="Detalii scurte despre recompensă…"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-800">
              Stoc (număr sau gol = nelimitat)
              <input
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                className={inputClass}
                placeholder="gol = nelimitat"
              />
            </label>
            <label className="flex cursor-pointer items-center gap-2 pt-7 text-sm font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-700"
              />
              Recompensă activă (vizibilă în Marketplace)
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-800 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : form.id ? <Check className="h-4 w-4" /> : <PlusCircle className="h-4 w-4" />}
              {saving ? 'Se salvează…' : form.id ? 'Salvează modificările' : 'Adaugă recompensa'}
            </button>
          </div>
        </form>
      </div>

      {/* List */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4 text-sm font-bold text-slate-900">
          Recompense în Marketplace-ul cu puncte ({items.length})
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-brand-700" /> Se încarcă…
          </div>
        ) : items.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-slate-500">
            Nu există recompense încă. Adaugă prima mai sus.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Titlu</th>
                  <th className="px-4 py-3 text-right">Puncte</th>
                  <th className="px-4 py-3 text-right">Stoc</th>
                  <th className="px-4 py-3 text-center">Stare</th>
                  <th className="px-4 py-3 text-right">Acțiuni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className={item.active ? '' : 'bg-slate-50/50'}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{item.title}</p>
                      {item.description && (
                        <p className="line-clamp-1 text-xs text-slate-500">{item.description}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-brand-700">
                      {item.points_cost}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                      {item.stock === null ? '∞' : item.stock}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(item)}
                        disabled={actingId === item.id}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition disabled:opacity-60 ${
                          item.active
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                      >
                        {actingId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                        {item.active ? 'Activă' : 'Inactivă'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => editItem(item)}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-700 hover:text-brand-700"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Editează
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item)}
                          disabled={actingId === item.id}
                          className="inline-flex items-center gap-1 rounded-full border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                        >
                          {actingId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                          Șterge
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
