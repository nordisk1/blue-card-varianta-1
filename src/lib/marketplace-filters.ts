import type { MarketplaceProduct } from '@/types/marketplace';

export interface MarketplaceFilters {
  minPrice: string;
  maxPrice: string;
  city: string;
  category: string;
}

export const EMPTY_FILTERS: MarketplaceFilters = { minPrice: '', maxPrice: '', city: '', category: '' };

export function parsePriceInput(value: string): number | null {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function filterProducts(products: MarketplaceProduct[], filters: MarketplaceFilters): MarketplaceProduct[] {
  const min = parsePriceInput(filters.minPrice);
  const max = parsePriceInput(filters.maxPrice);

  return products.filter((product) => {
    if (min !== null && product.price < min) return false;
    if (max !== null && product.price > max) return false;
    if (filters.city && product.city?.toLowerCase() !== filters.city.toLowerCase()) return false;
    if (filters.category && product.category !== filters.category) return false;
    return true;
  });
}

export function listCities(products: MarketplaceProduct[]): string[] {
  const byKey = new Map<string, string>();
  for (const product of products) {
    if (!product.city) continue;
    const key = product.city.toLowerCase();
    if (!byKey.has(key)) byKey.set(key, product.city);
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b, 'ro'));
}
