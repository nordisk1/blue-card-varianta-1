export const LISTING_PHOTO_MAX = 3;

export const PRODUCT_CATEGORIES = ['materials', 'tools', 'equipment'] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export type MarketplaceListingType = 'individual_sale' | 'company_showcase';

export const PRODUCT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  materials: 'Materiale de construcții',
  tools: 'Unelte',
  equipment: 'Echipamente de șantier',
};

export interface MarketplaceProduct {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  price: number;
  address: string;
  city: string | null;
  category: ProductCategory | null;
  photos: string[];
  listing_type: MarketplaceListingType;
  is_free_listing: boolean;
  country_code?: 'RO' | 'EN' | 'FR' | 'DE' | 'ES';
  source_language?: 'ro' | 'en' | 'fr' | 'de' | 'es';
  translated_title?: string;
  translated_description?: string;
  created_at: string;
}

export interface SellerSummary {
  user_id: string;
  full_name: string;
  slug: string | null;
  company_type?: string | null;
  blue_card_active?: boolean;
}

const priceFormatter = new Intl.NumberFormat('ro-RO', {
  style: 'currency',
  currency: 'RON',
  maximumFractionDigits: 2,
});

export function formatPrice(value: number): string {
  return priceFormatter.format(value);
}
