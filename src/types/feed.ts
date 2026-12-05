import type { MarketplaceProduct, SellerSummary } from '@/types/marketplace';

export type FeedCategory = 'community' | 'company' | 'job' | 'course' | 'completed_work';

export const FEED_CATEGORY_LABELS: Record<FeedCategory, string> = {
  community: 'Postare comunitate',
  company: 'Firmă',
  job: 'Loc de muncă',
  course: 'Curs',
  completed_work: 'Lucrare efectuată',
};

export interface FeedPost {
  id: string;
  author_id: string;
  category: FeedCategory;
  title: string;
  body: string;
  photos: string[];
  country_code?: 'RO' | 'EN' | 'FR' | 'DE' | 'ES';
  source_language?: 'ro' | 'en' | 'fr' | 'de' | 'es';
  translated_title?: string;
  translated_body?: string;
  portfolio_work_id: string | null;
  created_at: string;
}

export interface FeedPostWithAuthor extends FeedPost {
  author_name: string;
  author_slug: string | null;
  author_company_type: string | null;
  author_blue_card_active: boolean;
}

export type FeedFilter = 'all' | 'market' | 'liked' | FeedCategory;

export const FEED_PHOTO_MAX = 6;

export type FeedItem =
  | { kind: 'post'; key: string; created_at: string; post: FeedPostWithAuthor }
  | { kind: 'market'; key: string; created_at: string; product: MarketplaceProduct; seller: SellerSummary | undefined };
