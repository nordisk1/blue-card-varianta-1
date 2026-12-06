import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CreditCard, Loader2, PackageCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';
import FormError from '@/components/admin/FormError';

interface PhysicalOrder {
  id: string;
  order_type: 'initial' | 'replacement';
  status: 'pending_payment' | 'paid' | 'fulfilled' | 'cancelled';
  created_at: string;
}

export default function OrderPhysicalCardPage() {
  const { user, profile } = useAuth();
  const [orders, setOrders] = useState<PhysicalOrder[]>([]);
  const [address, setAddress] = useState('');
  const [lostDeclared, setLostDeclared] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const { data, error: loadError } = await supabase
      .from('blue_card_physical_orders')
      .select('id, order_type, status, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (loadError) setError('Starea comenzii cardului fizic nu a putut fi încărcată.');
    else setOrders((data ?? []) as PhysicalOrder[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let attempts = 0;
    void loadOrders();
    if (new URLSearchParams(window.location.search).get('physical') !== 'success') return;
    const interval = window.setInterval(() => {
      attempts += 1;
      void loadOrders();
      if (attempts >= 20) window.clearInterval(interval);
    }, 3000);
    return () => {
      window.clearInterval(interval);
    };
  }, [loadOrders, user]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('order');
    if (!user || params.get('physical') !== 'cancelled' || !orderId) return;
    let cancelled = false;
    void supabase.functions
      .invoke('cancel-blue-card-physical-checkout', {
        body: { orderId },
      })
      .then(({ error: cancelError }) => {
        if (cancelled) return;
        if (cancelError) setError(cancelError.message || 'Comanda anulată nu a putut fi închisă.');
        void loadOrders();
      });
    return () => {
      cancelled = true;
    };
  }, [loadOrders, user]);

  const hasPaidCard = orders.some((order) => order.status === 'paid' || order.status === 'fulfilled');
  const hasPendingOrder = orders.some((order) => order.status === 'pending_payment');
  const orderType = hasPaidCard ? 'replacement' : 'initial';

  const startOrder = async () => {
    if (!user || !profile?.blue_card_active || submitting) return;

    if (address.trim().length < 8) {
      setError('Completează mai întâi adresa completă de livrare (minim 8 caractere), apoi apasă pe card.');
      return;
    }

    if (orderType === 'replacement' && !lostDeclared) {
      setError('Bifează declarația de pierdere a cardului anterior, apoi apasă pe card.');
      return;
    }

    setSubmitting(true);
    setError('');
    const { data, error: checkoutError } = await supabase.functions.invoke('create-blue-card-physical-checkout', {
      body: {
        deliveryAddress: address.trim(),
        orderType,
        lostCardDeclared: orderType === 'replacement' && lostDeclared,
      },
    });
    if (checkoutError) {
      setError(checkoutError.message || 'Plata cardului fizic nu a putut fi inițiată.');
      setSubmitting(false);
      return;
    }
    if (!data || typeof data.url !== 'string' || !data.url.startsWith('https://stripe.com')) {
      setError('Stripe nu a returnat un link de plată valid.');
      setSubmitting(false);
      return;
    }
    window.location.assign(data.url);
  };
  if (!profile?.blue_card_active) {
    return (
      <>
        <Helmet>
          <title>Comandă Card Fizic | Blue Card România</title>
        </Helmet>
        <section className="mx-auto my-12 max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center text-black shadow-sm">
          <h2 className="text-xl font-black text-black">Comandă Card Blue Card Fizic</h2>
          <p className="mt-2 text-sm text-neutral-800">
            Pentru a comanda cardul fizic (80 lei, plată unică), trebuie mai întâi să ai un cont și cardul virtual activ.
          </p>
          <Link
            to={user ? '/solicita' : '/cont'}
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            {user ? 'Activează cardul virtual' : 'Intră în cont / Creează cont'}
          </Link>
        </section>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>Comandă Card Fizic | Blue Card România</title>
        <meta property="og:image" content="https://www.bluecard.ro" />
      </Helmet>

      <section className="mx-auto my-8 max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 text-black shadow-sm">
        <h3 className="flex items-center gap-2 text-lg font-bold text-black">
          <CreditCard className="h-5 w-5 text-black" />
          Card Blue Card fizic
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-neutral-800">
          Card fizic: 80 lei, plată unică. Dacă îl pierzi, declară pierderea și poți comanda un înlocuitor la același preț.
        </p>

        {loading ? (
          <div className="mt-4 flex items-center gap-2 text-sm text-neutral-700">
            <Loader2 className="h-4 w-4 animate-spin" /> Se verifică comenzile...
          </div>
        ) : (
          <>
            {orders.length > 0 && (
              <ul className="mt-4 space-y-2 text-sm text-black">
                {orders.map((order) => (
                  <li key={order.id} className="flex items-center gap-2">
                    <PackageCheck className="h-4 w-4 text-black" />
                    {order.order_type === 'initial' ? 'Card inițial' : 'Înlocuire'}
                    {' · '}
                    {order.status === 'pending_payment'
                      ? 'plată în așteptare'
                      : order.status === 'paid'
                        ? 'plătit · în pregătire'
                        : order.status === 'fulfilled'
                          ? 'expediat'
                          : 'anulat'}
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              onClick={() => void loadOrders()}
              className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-black underline hover:text-neutral-700"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Reîncarcă starea comenzii
            </button>

            {!hasPendingOrder && (
              <div className="mt-5 space-y-4">
                <label className="block text-sm font-semibold text-black">
                  Adresa completă de livrare
                  <textarea
                    value={address}
                    onChange={(event) => {
                      setAddress(event.target.value);
                      if (error) setError('');
                    }}
                    rows={2}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-black placeholder:text-neutral-400 focus:border-black focus:outline-none focus:ring-2 focus:ring-black/15"
                    placeholder="Județ, localitate, stradă, număr, bloc/apartament"
                    required
                  />
                </label>

                {orderType === 'replacement' && (
                  <label className="flex items-start gap-2 text-sm text-black">
                    <input
                      type="checkbox"
                      checked={lostDeclared}
                      onChange={(event) => {
                        setLostDeclared(event.target.checked);
                        if (error) setError('');
                      }}
                      className="mt-1 h-4 w-4 accent-black"
                    />
                    Declar că am pierdut cardul fizic și solicit înlocuirea acestuia.
                  </label>
                )}

                {error && <FormError message={error} />}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 text-black">
                  <div className="text-center">
                    <h4 className="text-base font-black uppercase tracking-wide text-black">
                      {orderType === 'initial' ? 'Comandă card' : 'Comandă card înlocuitor'}
                    </h4>
                    <p className="mt-0.5 text-xs font-semibold text-black">
                      Apasă pe card pentru plată · 80 lei (Stripe)
                    </p>
                  </div>

                  <div className="mt-5 grid grid-cols-1 items-center gap-3 md:grid-cols-12">
                    <div className="space-y-2.5 md:col-span-4">
                      <div className="relative rounded-xl border border-slate-300 bg-white p-2.5 text-xs shadow-xs">
                        <p className="font-bold text-black">Numele tău</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-neutral-800">
                          Imprimat clar pe card alături de statutul tău activ.
                        </p>
                        <span className="hidden md:block absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-r border-t border-slate-300 bg-white" />
                      </div>

                      <div className="relative rounded-xl border border-slate-300 bg-white p-2.5 text-xs shadow-xs">
                        <p className="font-bold text-black">Meseria</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-neutral-800">
                          Calificările și specializările tale afișate direct pe card.
                        </p>
                        <span className="hidden md:block absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-r border-t border-slate-300 bg-white" />
                      </div>

                      <div className="relative rounded-xl border border-slate-300 bg-white p-2.5 text-xs shadow-xs">
                        <p className="font-bold text-black">Recomandat de comunitate</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-neutral-800">
                          Încredere validată de colegii și clienții din platformă.
                        </p>
                        <span className="hidden md:block absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-r border-t border-slate-300 bg-white" />
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center py-2 md:col-span-4">
                      <button
                        type="button"
                        onClick={() => void startOrder()}
                        disabled={submitting}
                        title="Click pentru a comanda cardul prin Stripe (80 lei)"
                        className="group relative w-60 overflow-hidden rounded-xl shadow-md transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:ring-2 hover:ring-black focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <img
                          src="/card-fizic.webp"
                          alt="Comandă card Blue Card fizic"
                          width={720}
                          height={480}
                          loading="lazy"
                          decoding="async"
                          className="block h-auto w-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                        />

                        {submitting && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-white/90 text-black">
                            <Loader2 className="h-6 w-6 animate-spin text-black" />
                            <span className="text-xs font-bold text-black">Se deschide Stripe...</span>
                          </div>
                        )}
                      </button>
                    </div>

                    <div className="space-y-2.5 md:col-span-4">
                      <div className="relative rounded-xl border border-slate-300 bg-white p-2.5 text-xs shadow-xs">
                        <span className="hidden md:block absolute -left-1.5 top-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-l border-slate-300 bg-white" />
                        <p className="font-bold text-black">Acoperire națională</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-neutral-800">
                          Valabil și recunoscut oriunde în România, pe orice șantier.
                        </p>
                      </div>

                      <div className="relative rounded-xl border border-slate-300 bg-white p-2.5 text-xs shadow-xs">
                        <span className="hidden md:block absolute -left-1.5 top-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-l border-slate-300 bg-white" />
                        <p className="font-bold text-black">Cod QR</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-neutral-800">
                          Scanează să vezi profilul complet, portofoliul și recenziile tale.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
