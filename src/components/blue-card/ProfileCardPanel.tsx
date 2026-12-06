import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type { Profile } from '@/types/profile';
import {
  downloadCanvas,
  printProfileCards,
  renderProfileCardBack,
  renderProfileCardFront,
} from '@/lib/profile-card';

interface ProfileCardPanelProps {
  profile: Profile;
  canPrint: boolean;
}

export default function ProfileCardPanel({ profile, canPrint }: ProfileCardPanelProps) {
  const [working, setWorking] = useState<'front' | 'back' | 'print' | null>(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<{ front: string; back: string } | null>(null);
  const [previewError, setPreviewError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setPreview(null);
    setPreviewError('');
    void Promise.all([renderProfileCardFront(profile), renderProfileCardBack(profile)])
      .then(([front, back]) => {
        if (!cancelled) setPreview({ front: front.toDataURL('image/png'), back: back.toDataURL('image/png') });
      })
      .catch((previewFailure: unknown) => {
        if (!cancelled) setPreviewError(previewFailure instanceof Error ? previewFailure.message : 'Previzualizarea cardului nu a putut fi generată.');
      });
    return () => { cancelled = true; };
  }, [profile]);

  const download = async (target: 'front' | 'back') => {
    setWorking(target);
    setError('');
    try {
      const canvas =
        target === 'front'
          ? await renderProfileCardFront(profile)
          : await renderProfileCardBack(profile);
      downloadCanvas(canvas, `blue-card-${profile.slug}-${target === 'front' ? 'fata' : 'verso'}.png`);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : 'Cardul nu a putut fi generat.');
    } finally {
      setWorking(null);
    }
  };

  const print = async () => {
    setWorking('print');
    setError('');
    try {
      await printProfileCards(profile);
    } catch (printError) {
      setError(printError instanceof Error ? printError.message : 'Printarea nu a putut fi pregătită.');
    } finally {
      setWorking(null);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Card profesional</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">Față și verso pentru download sau print</h2>
          <p className="mt-1 text-sm text-slate-500">Format card CR80, 85,6 × 53,98 mm.</p>
        </div>
      </div>

      {preview ? (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">Față</p>
            <img src={preview.front} alt="Fața cardului pregătit pentru print" className="w-full rounded-2xl shadow-lg" />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">Verso</p>
            <img src={preview.back} alt="Versoul cardului pregătit pentru print" className="w-full rounded-2xl shadow-lg" />
          </div>
        </div>
      ) : (
        <p className="mt-6 text-sm text-slate-600">{previewError || 'Se pregătește previzualizarea cardului...'}</p>
      )}

      {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
      {canPrint && (!profile.profile_completed || (profile.account_status !== 'active' && !profile.blue_card_active)) && (
        <p className="mt-4 text-sm text-amber-800">Profilul nu este public în acest moment; codul QR va funcționa public după publicarea profilului.</p>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => void download('front')} disabled={working !== null} className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          <Download className="h-4 w-4" /> Descarcă fața
        </button>
        <button type="button" onClick={() => void download('back')} disabled={working !== null} className="inline-flex items-center gap-2 rounded-full border border-brand-700 px-5 py-2.5 text-sm font-semibold text-brand-700 disabled:opacity-50">
          <Download className="h-4 w-4" /> Descarcă verso
        </button>
        {canPrint && (
          <button type="button" onClick={() => void print()} disabled={working !== null} className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50">
            <Printer className="h-4 w-4" /> Printează față + verso
          </button>
        )}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Fișierele PNG pot fi folosite cu aplicații de print și nu necesită Wallet, certificate sau servicii externe.
      </p>
    </section>
  );
}
