import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, Loader2, MapPin, Store } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { listingPhotoUrl } from '@/lib/marketplace-photos';
import type { MarketplaceProduct, SellerSummary } from '@/types/marketplace';
import { formatPrice } from '@/types/marketplace';
import BrandLogo from '@/components/layout/BrandLogo';

export default function MarketplaceListingDetail() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<MarketplaceProduct | null>(null);
  const [seller, setSeller] = useState<SellerSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!id) return;
      const { data } = await supabase.from('marketplace_products').select('*').eq('id', id).maybeSingle();
      if (cancelled) return;
      if (!data) { setLoading(false); return; }
      setProduct(data as MarketplaceProduct);
      const { data: profile } = await supabase.from('public_profiles').select('user_id, full_name, slug, company_type, blue_card_active').eq('user_id', data.seller_id).maybeSingle();
      if (!cancelled) { setSeller(profile as SellerSummary | null); setLoading(false); }
    }
    void load();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand-700" /></div>;
  if (!product) return <div className="min-h-screen bg-slate-50 p-10 text-center"><h1 className="text-xl font-bold">Anunțul nu a fost găsit</h1><Link to="/marketplace" className="mt-4 inline-block font-semibold text-brand-700">Înapoi la Marketplace</Link></div>;

  const canonical = `https://www.bluecard.ro/marketplace/${product.id}`;
  return (
    <div className="min-h-screen bg-slate-50">
      <Helmet>
        <title>{product.title} | Marketplace Blue Card</title>
        <meta name="description" content={`${product.title}, ${formatPrice(product.price)}. ${product.description.slice(0, 170)}`} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={product.title} />
        <meta property="og:description" content={product.description.slice(0, 220)} />
        <meta property="og:url" content={canonical} />
        {product.photos[0] && <meta property="og:image" content={listingPhotoUrl(product.photos[0])} />}
      </Helmet>
      <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5"><BrandLogo /><Link to="/marketplace" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700"><ArrowLeft className="h-4 w-4" /> Marketplace</Link></div></header>
      <main className="mx-auto max-w-4xl px-5 py-10">
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {product.photos[0] && <img src={listingPhotoUrl(product.photos[0])} alt={product.title} className="max-h-[520px] w-full object-cover" />}
          <div className="p-6 sm:p-8">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase text-brand-700"><Store className="h-4 w-4" /> Anunț Marketplace</p>
            <h1 className="mt-4 text-3xl font-bold text-slate-900">{product.title}</h1>
            <p className="mt-2 text-2xl font-bold text-brand-700">{formatPrice(product.price)}</p>
            <p className="mt-2 flex items-center gap-2 text-sm text-slate-500"><MapPin className="h-4 w-4" /> {product.address}</p>
            <p className="mt-6 whitespace-pre-line leading-relaxed text-slate-700">{product.description}</p>
            {seller?.slug && <Link to={`/profil/${seller.slug}`} className="mt-6 block font-semibold text-brand-700">Vânzător: {seller.full_name}</Link>}
            {product.photos.length > 1 && <div className="mt-6 grid gap-3 sm:grid-cols-3">{product.photos.slice(1).map(photo => <img key={photo} src={listingPhotoUrl(photo)} alt={product.title} className="aspect-square w-full rounded-xl object-cover" />)}</div>}
          </div>
        </article>
      </main>
    </div>
  );
}
