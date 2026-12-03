import { ImageIcon, MapPin, User } from 'lucide-react';
import { formatPrice, PRODUCT_CATEGORY_LABELS, type MarketplaceProduct, type SellerSummary } from '@/types/marketplace';
import { listingPhotoUrl } from '@/lib/marketplace-photos';
import { Link } from 'react-router-dom';

interface ProductCardProps {
  product: MarketplaceProduct;
  seller: SellerSummary | undefined;
}

export default function ProductCard({ product, seller }: ProductCardProps) {
  const cover = product.photos[0];

  return (
    <Link
      to={`/marketplace/${product.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {cover ? (
          <img
            src={listingPhotoUrl(cover)}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-300">
            <ImageIcon className="h-10 w-10" />
          </div>
        )}
        <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-sm font-bold text-slate-900 shadow-sm">
          {formatPrice(product.price)}
        </span>
        {product.category && (
          <span className="absolute left-3 top-3 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold text-white">
            {PRODUCT_CATEGORY_LABELS[product.category]}
          </span>
        )}
        {product.listing_type === 'company_showcase' && (
          <span className="absolute right-3 top-3 rounded-full bg-blue-700 px-3 py-1 text-xs font-semibold text-white">
            Firmă · prezentare
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h2 className="line-clamp-2 text-lg font-bold leading-[1.2] text-slate-900">{product.title}</h2>
        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">{product.description}</p>
        <div className="mt-auto flex flex-col gap-1.5 border-t border-slate-100 pt-3 text-sm text-slate-500">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 flex-shrink-0 text-slate-400" />
            <span className="truncate">{product.address}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <User className="h-4 w-4 flex-shrink-0 text-slate-400" />
            <span className="truncate">{seller?.full_name ?? 'Membru Blue Card'}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
