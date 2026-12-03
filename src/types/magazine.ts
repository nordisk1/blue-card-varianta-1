export type MagazineCategory = 'reportage' | 'news' | 'advertorial' | 'tech';

export type MagazineArticleStatus = 'pending_review' | 'approved' | 'rejected';

export interface MagazineMedia {
  type: 'image' | 'video';
  url: string;
  caption?: string;
}

export interface MagazineArticle {
  id: string;
  user_id?: string | null;
  author_name: string;
  author_role?: string;
  title: string;
  slug?: string;
  lead: string;
  content: string;
  category: MagazineCategory;
  site_location?: string;
  county?: string;
  image_url: string;
  external_link?: string;
  is_sponsored?: boolean;
  views_count?: number;
  likes_count?: number;
  created_at: string;
  // Review workflow
  status?: MagazineArticleStatus;
  review_notes?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  // Reporter media (short videos + extra photos)
  media?: MagazineMedia[];
}

export const statusLabels: Record<MagazineArticleStatus, { label: string; badgeColor: string }> = {
  pending_review: {
    label: 'În așteptarea aprobării',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  approved: {
    label: 'Aprobat',
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  rejected: {
    label: 'Returnat pentru modificări',
    badgeColor: 'bg-red-100 text-red-900 border-red-300',
  },
};

export const categoryLabels: Record<MagazineCategory, { label: string; badgeColor: string; icon: string }> = {
  reportage: {
    label: 'Reportaj Șantier',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
    icon: 'HardHat',
  },
  news: {
    label: 'Știri Construcții',
    badgeColor: 'bg-blue-100 text-blue-900 border-blue-300',
    icon: 'Newspaper',
  },
  advertorial: {
    label: 'Advertorial / Reclamă',
    badgeColor: 'bg-purple-100 text-purple-900 border-purple-300',
    icon: 'Megaphone',
  },
  tech: {
    label: 'Tehnologii & Materiale',
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    icon: 'Wrench',
  },
};
