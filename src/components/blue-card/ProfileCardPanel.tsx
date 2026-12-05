import { useState } from 'react';
import { Download, Printer, RotateCw } from 'lucide-react';
import type { Profile } from '@/types/profile';
import {
  downloadCanvas,
  printProfileCards,
  renderProfileCardBack,
  renderProfileCardFront,
} from '@/lib/profile-card';
import CardQrCode from '@/components/blue-card/CardQrCode';

interface ProfileCardPanelProps {
  profile: Profile;
  canPrint: boolean;
}

export default function ProfileCardPanel({ profile, canPrint }: ProfileCardPanelProps) {
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [working, setWorking] = useState<'front' | 'back' | 'print' | null>(null);
  const [error, setError] = useState('');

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

  const location = [profile.city, profile.county].filter(Boolean).join(', ');

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Card profesional</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">Față și verso pentru download sau print</h2>
          <p className="mt-1 text-sm text-slate-500">Format card CR80, 85,6 × 53,98 mm.</p>
        </div>
        <button
          type="button"
          onClick={() => setSide((current) => current === 'front' ? 'back' : 'front')}
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-brand-700 hover:text-brand-700"
        >
          <RotateCw className="h-4 w-4" />
          Vezi {side === 'front' ? 'verso' : 'fața'}
        </button>
      </div>

      <div className="mx-auto mt-6 aspect-[1.586] w-full max-w-2xl overflow-hidden rounded-3xl bg-gradient-to-br from-[#12385c] via-[#071727] to-[#020812] text-white shadow-2xl">
        {side === 'front' ? (
          <div className="relative flex h-full flex-col p-6 sm:p-8">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-lg font-black"><span className="text-amber-300">BC</span> BLUE CARD</p>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-200">Profesionist în construcții</p>
              </div>
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="h-24 w-24 rounded-2xl border-4 border-white/20 object-cover sm:h-32 sm:w-32" />
              ) : (
                <span className="flex h-24 w-24 items-center justify-center rounded-2xl bg-white/10 text-2xl font-black sm:h-32 sm:w-32">
                  {profile.full_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}
                </span>
              )}
            </div>
            <div className="mt-auto max-w-[70%]">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Nume</p>
              <p className="truncate text-2xl font-bold sm:text-3xl">{profile.full_name}</p>
              <p className="mt-1 truncate text-sm font-semibold text-blue-100">{profile.profession || 'Firmă de construcții'}</p>
              <p className="mt-1 truncate text-xs text-slate-400">{location}</p>
            </div>
            <div className="absolute bottom-6 right-6">
              <CardQrCode value={`https://www.bluecard.ro/profil/${profile.slug}`} size={92} />
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col p-7 sm:p-9">
            <p className="text-xl font-black text-amber-300">BLUE CARD</p>
            <h3 className="mt-1 text-lg font-bold">Comunitate. Profesie. Încredere.</h3>
            <ul className="mt-5 list-disc space-y-2 pl-5 text-xs leading-relaxed text-blue-50 sm:text-sm">
              <li>Serviciu digital privat pentru profiluri, portofolii și comunitatea construcțiilor.</li>
              <li>Verificarea internă nu înlocuiește o autorizație, diplomă sau calificare oficială.</li>
              <li>Sindicatul Virtual oferă cod de onoare, voturi și funcții comunitare; nu este organizație sindicală oficială.</li>
              <li>Codul QR de pe față deschide profilul public unic al titularului.</li>
            </ul>
            <p className="mt-auto text-[11px] text-slate-400">ID {profile.user_id.slice(0, 8).toUpperCase()} · bluecard.ro</p>
          </div>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-red-700">{error}</p>}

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
