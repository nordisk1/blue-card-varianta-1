import type { AccountType } from '@/data/accountPlans';

export type AdminRoleKey =
  | 'administrator_secondary'
  | 'moderator'
  | 'regional_representative';

export interface AdminRole {
  role_key: AdminRoleKey;
  county: string | null;
}

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface BlueCardRequest {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  county: string;
  account_type: AccountType;
  created_at: string;
  status?: RequestStatus;
  payment_unlocked?: boolean;
  reviewed_at?: string | null;
  admin_notes?: string | null;
}
