export type AccountCategory = 'individual' | 'company';
export type AccountStatus = 'pending_payment' | 'active' | 'past_due' | 'canceled';

export type CompanyType = 'course_provider' | 'materials_supplier' | 'construction_company';

export interface Profile {
  user_id: string;
  account_category: AccountCategory;
  company_type: CompanyType | null;
  full_name: string;
  phone: string;
  county: string;
  city: string | null;
  age: number | null;
  profession: string | null;
  cui: string | null;
  address: string | null;
  administrator: string | null;
  website: string | null;
  email: string | null;
  founded_year: number | null;
  services: string[] | null;
  avatar_url: string | null;
  bio: string | null;
  profile_completed: boolean;
  account_status: AccountStatus;
  marketplace_access: boolean;
  blue_card_active: boolean;
  country_code: 'RO' | 'EN' | 'FR' | 'DE' | 'ES';
  content_language: 'ro' | 'en' | 'fr' | 'de' | 'es';
  referral_code: string;
  slug: string | null;
  created_at: string;
  updated_at: string;
}

export interface PortfolioWork {
  id: string;
  user_id: string;
  title: string;
  work_type: string;
  address: string | null;
  description: string | null;
  position: number;
  created_at: string;
}

export interface PortfolioPhoto {
  id: string;
  work_id: string;
  user_id: string;
  storage_path: string;
  position: number;
  created_at: string;
}

export interface PortfolioWorkWithPhotos extends PortfolioWork {
  photos: PortfolioPhoto[];
}

export const COMPANY_TYPE_LABELS: Record<CompanyType, string> = {
  course_provider: 'Furnizor cursuri',
  materials_supplier: 'Furnizor materiale',
  construction_company: 'Firmă construcții',
};

export const COMPANY_TYPE_OPTIONS: { value: CompanyType; label: string }[] = [
  { value: 'construction_company', label: 'Firmă construcții' },
  { value: 'materials_supplier', label: 'Furnizor materiale' },
  { value: 'course_provider', label: 'Furnizor cursuri' },
];

export const WORK_TYPES = [
  'Construcție rezidențială',
  'Construcție comercială',
  'Construcție industrială',
  'Finisaje interioare',
  'Finisaje exterioare',
  'Instalații sanitare',
  'Instalații electrice',
  'Tmplărie',
  'Zidărie',
  'Acoperișuri',
  'Excavări și fundații',
  'Pavaje și drumuri',
  'Renoare',
  'Altele',
];

export const PORTFOLIO_MAX_WORKS = 6;
export const PORTFOLIO_MIN_PHOTOS = 3;
export const PORTFOLIO_MAX_PHOTOS = 6;
