import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, ImageIcon, MapPin, ShoppingBag, User, X } from 'lucide-react';
import { formatPrice, PRODUCT_CATEGORY_LABELS, type MarketplaceProduct, type SellerSummary } from '@/types/marketplace';
import { listingPhotoUrl } from '@/lib/marketplace-photos';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/use-auth';
import SellProductModal from '@/components/marketplace/SellProductModal';

interface ProductDetailModalProps {
  product: MarketplaceProduct;
  seller: SellerSummary | undefined;
  onClose: () => void;
}

export default function ProductDetailModal({ product, seller, onClose }: ProductDetailModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const activePhoto = product.photos[activeIndex];

  const { user } = useAuth();
  const isSeller = user?.id === product.seller_id;
  const [saleStatus, setSaleStatus] = useState<'loading' | 'open' | 'sold' | 'error'>('loading');
  const [selling, setSelling] = useState(false);

  const loadSale = useCallback(async () => {
    setSaleStatus('loading');
    const { data, error } = await supabase
      .from('marketplace_sales')
      .select('id')
      .eq('product_id', product.id)
      .maybeSingle();
    if (error) {
      setSaleStatus('error');
      return;
    }
    setSaleStatus(data ? 'sold' : 'open');
  }, [product.id]);

  useEffect(() => {
    if (isSeller && product.listing_type === 'individual_sale') void loadSale();
  }, [isSeller, product.listing_type, loadSale]);

  return (
    <>
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-700">Anunț</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-0 overflow-y-auto md:grid-cols-[1.2fr_1fr]">
          <div className="p-6">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-100">
              {activePhoto ? (
                <img src={listingPhotoUrl(activePhoto)} alt={product.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-slate-300">
                  <ImageIcon className="h-10 w-10" />
                </div>
              )}
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {product.photos.map((path, index) => (
                <button
                  key={path}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Poza ${index + 1}`}
                  className={`aspect-square overflow-hidden rounded-lg border-2 transition-all ${
                    index === activeIndex ? 'border-brand-700' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={listingPhotoUrl(path)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-5 p-6 md:pl-0">
            <div>
              <p className="text-2xl font-bold text-brand-700">{formatPrice(product.price)}</p>
              {product.listing_type === 'company_showcase' && (
                <p className="mt-2 inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                  Prezentare de firmă · fără tranzacții prin platformă
                </p>
              )}
              {product.category && (
                <p className="mt-2 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">
                  {PRODUCT_CATEGORY_LABELS[product.category]}
                </p>
              )}
              <h2 className="mt-2 text-2xl font-bold leading-[1.2] text-slate-900">{product.title}</h2>
            </div>
            <p className="whitespace-pre-line text-base leading-relaxed text-slate-600">{product.description}</p>
            {isSeller && product.listing_type === 'individual_sale' && (
              <div>
                {saleStatus === 'loading' && <p className="text-sm text-slate-500">Se verifică starea anunțului...</p>}
                {saleStatus === 'error' && (
                  <p className="text-sm text-red-700">Starea anunțului nu a putut fi verificată. Încearcă din nou.</p>
                )}
                {saleStatus === 'sold' && (
                  <p className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">
                    <BadgeCheck className="h-4 w-4" />
                    Anunț vândut
                  </p>
                )}
                {saleStatus === 'open' && (
                  <button
                    type="button"
                    onClick={() => setSelling(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-md"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Marchează ca vândut
                  </button>
                )}
              </div>
            )}
            <div className="space-y-3 border-t border-slate-200 pt-5 text-sm text-slate-700">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400" />
                <span>{product.address}</span>
              </p>
              <p className="flex items-start gap-2">
                <User className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400" />
                <span>
                  {seller?.slug ? (
                    <a href={`/profil/${seller.slug}`} className="font-semibold text-brand-700 hover:text-brand-800">
                      {seller.full_name}
                    </a>
                  ) : (
                    seller?.full_name ?? 'Membru Blue Card'
                  )}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
      {selling && (
        <SellProductModal
          product={product}
          onClose={() => setSelling(false)}
          onSold={() => {
            setSelling(false);
            void loadSale();
          }}
        />
      )}
    </>
  );
}
