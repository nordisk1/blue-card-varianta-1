import React, { useState, useMemo, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { supabase } from '@/lib/supabase';

interface Membru {
  id: string;
  nume: string;
  tip: 'fizica' | 'firma';
  meserie: string;
  locatie: string;
  telefon: string;
  username: string;
}

interface ProfileRow {
  user_id: string;
  account_category: 'company' | 'individual';
  full_name: string | null;
  phone: string | null;
  county: string | null;
  profession: string | null;
  slug: string | null;
}

export default function Membrii() {
  const PAGE_SIZE = 30;
  const [membri, setMembri] = useState<Membru[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [eroare, setErare] = useState<string | null>(null);
  
  const [cautareMeserie, setCautareMeserie] = useState<string>('');
  const [filtruTip, setFiltruTip] = useState<'toți' | 'fizica' | 'firma'>('toți');
  const [filtruLocatie, setFiltruLocatie] = useState<string>('toate');
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [cautareMeserie, filtruTip, filtruLocatie]);

    useEffect(() => {
    let isMounted = true;
    async function fetchMembrii() {
      try {
        setLoading(true);
        // CORECTAT DEFINITIV: Folosește exact 'account_category'
        let query = supabase
          .from('public_profiles')
          .select('user_id, account_category, full_name, phone, county, profession, slug', { count: 'exact' });

        if (filtruTip !== 'toți') {
          query = query.eq('account_category', filtruTip === 'firma' ? 'company' : 'individual');
        }
        if (filtruLocatie !== 'toate') query = query.eq('county', filtruLocatie);
        if (cautareMeserie.trim()) query = query.ilike('profession', `%${cautareMeserie.trim()}%`);

        const { data, count, error } = await query
          .order('full_name')
          .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

        if (error) throw error;

        if (data && isMounted) {
          const membriMapati: Membru[] = (data as ProfileRow[]).map((item) => ({
            id: item.user_id || Math.random().toString(),
            nume: item.full_name || 'Membru Blue Card',
            tip: item.account_category === 'company' ? 'firma' : 'fizica',
            meserie: item.profession || 'Expert Construcții',
            locatie: item.county || 'Nespecificată',
            telefon: item.phone || '',
            username: item.slug || ''
          }));
          setMembri(membriMapati);
          setTotal(count ?? membriMapati.length);
        }
      } catch (err: unknown) {
        if (isMounted) {
          setErare(err instanceof Error ? err.message : 'Eroare la baza de date.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchMembrii();
    return () => { isMounted = false; };
  }, [cautareMeserie, filtruLocatie, filtruTip, page]);

  const optiuniLocatii = useMemo(() => {
    const locatiiUnice = new Set<string>();
    membri.forEach(m => {
      if (m.locatie && m.locatie.trim() !== '') locatiiUnice.add(m.locatie.trim());
    });
    return ['toate', ...Array.from(locatiiUnice).sort()];
  }, [membri]);

  const membriFiltrati = membri;
  return (
    <div className="bg-slate-50 min-h-[80vh]">
      <Helmet><title>Membri Certificați | Blue Card</title></Helmet>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-extrabold text-blue-900 mb-3">Membri Certificați Blue Card</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-4 flex bg-slate-100 p-1 rounded-xl w-full">
              {(['toți', 'fizica', 'firma'] as const).map((tip) => (
                <button key={tip} onClick={() => setFiltruTip(tip)} className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition-all ${filtruTip === tip ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>{tip === 'toți' ? 'Toți' : tip === 'fizica' ? 'P. Fizice' : 'Firme'}</button>
              ))}
            </div>
            <div className="md:col-span-5 relative w-full">
              <input type="text" placeholder="Caută după meserie..." value={cautareMeserie} onChange={(e) => setCautareMeserie(e.target.value)} className="w-full pl-4 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs h-10" />
            </div>
            <div className="md:col-span-3 w-full">
              <select value={filtruLocatie} onChange={(e) => setFiltruLocatie(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs h-10 text-slate-700 font-bold uppercase">
                <option value="toate">📍 Toate Județele</option>
                {optiuniLocatii.filter(l => l !== 'toate').map((loc) => (<option key={loc} value={loc}>{loc}</option>))}
              </select>
            </div>
          </div>
        </div>
        {loading ? (
          <div className="h-[20vh] w-full flex flex-col items-center justify-center"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>
        ) : eroare ? (
          <div className="text-center py-8 text-red-600 bg-red-50 rounded-2xl text-sm font-medium">⚠️ {eroare}</div>
        ) : membriFiltrati.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {membriFiltrati.map((membru) => (
              <div key={membru.id} className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <span className={`text-xs font-bold uppercase px-2 py-1 rounded ${membru.tip === 'firma' ? 'bg-amber-50 text-amber-700' : 'bg-teal-50 text-teal-700'}`}>{membru.tip === 'firma' ? '🏢 Firmă' : '👷 Persoană Fizică'}</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-4 line-clamp-1">{membru.nume}</h3>
                  <div className="space-y-2 text-sm text-slate-600 mb-6">
                    <p><span className="text-slate-400 font-medium">Meserie:</span> {membru.meserie}</p>
                    <p><span className="text-slate-400 font-medium">Județ:</span> {membru.locatie}</p>
                    {membru.telefon && <p><span className="text-slate-400 font-medium">Telefon:</span> {membru.telefon}</p>}
                  </div>
                </div>
                {membru.username ? (
                  <a href={`/profil/${membru.username}`} className="w-full bg-blue-600 hover:bg-blue-700 text-white text-center text-sm font-semibold py-3 rounded-xl block">Vezi Profil</a>
                ) : (
                  <span className="w-full bg-slate-100 text-slate-500 text-center text-sm font-semibold py-3 rounded-xl block">Profil în completare</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed text-slate-400 text-sm">Nu am găsit membri conform filtrelor selectate.</div>
        )}
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setPage((value) => Math.max(0, value - 1))}
            disabled={page === 0 || loading}
            className="rounded-md bg-white px-4 py-2 font-semibold text-slate-700 shadow-sm disabled:opacity-50"
          >
            Înapoi
          </button>
          <span className="text-sm text-slate-600">
            Pagina {page + 1} din {Math.max(1, Math.ceil(total / PAGE_SIZE))}
          </span>
          <button
            type="button"
            onClick={() => setPage((value) => value + 1)}
            disabled={(page + 1) * PAGE_SIZE >= total || loading}
            className="rounded-md bg-white px-4 py-2 font-semibold text-slate-700 shadow-sm disabled:opacity-50"
          >
            Următoarea
          </button>
        </div>
      </div>
    </div>
  );
}
