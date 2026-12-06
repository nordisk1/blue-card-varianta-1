import {
  Activity,
  CreditCard,
  Gift,
  LogOut,
  Newspaper,
  Send,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import BrandLogo from '@/components/layout/BrandLogo';
import MetricCards from '@/components/admin/MetricCards';
import RequestsTable from '@/components/admin/RequestsTable';
import ProfilesTable from '@/components/admin/ProfilesTable';
import TestEmailCard from '@/components/admin/TestEmailCard';
import MembersCard from '@/components/admin/MembersCard';
import ModerationCard from '@/components/admin/ModerationCard';
import UserAccessCard from '@/components/admin/UserAccessCard';
import BlueCardReviewCard from '@/components/admin/BlueCardReviewCard';
import PointsMarketplaceCard from '@/components/admin/PointsMarketplaceCard';
import MeetingInvitationsCard from '@/components/admin/MeetingInvitationsCard';
import MagazineReviewCard from '@/components/admin/MagazineReviewCard';
import type { AdminRole } from '@/types/admin';

interface AdminDashboardProps {
  email: string;
  currentUserId: string;
  isAdmin: boolean;
  roles: AdminRole[];
  onSignOut: () => void;
}

type AdminSection = 'requests' | 'verifications' | 'members' | 'profiles' | 'moderation' | 'magazine' | 'points' | 'invitations' | 'system';

export default function AdminDashboard({
  email,
  currentUserId,
  isAdmin,
  roles,
  onSignOut,
}: AdminDashboardProps) {
  const isSecondaryAdmin = roles.some((role) => role.role_key === 'administrator_secondary');
  const canModerate =
    isAdmin ||
    isSecondaryAdmin ||
    roles.some((role) => role.role_key === 'moderator');
  const regionalRole = roles.find((role) => role.role_key === 'regional_representative');
  const canViewMembers = isAdmin || isSecondaryAdmin || Boolean(regionalRole?.county);
  const [activeSection, setActiveSection] = useState<AdminSection>(() => {
    if (isAdmin) return 'requests';
    return regionalRole && !isSecondaryAdmin && !canModerate ? 'profiles' : 'moderation';
  });
  const roleLabel = isAdmin
    ? 'Super Administrator'
    : isSecondaryAdmin
      ? 'Administrator secundar'
      : regionalRole
        ? 'Reprezentant regional'
        : 'Moderator';

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <BrandLogo />
            <span className="hidden rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700 sm:inline-block">
              {roleLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden max-w-xs truncate text-xs font-semibold text-slate-600 sm:block">
              {email}
            </span>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-700 hover:text-brand-700 sm:block"
            >
              Vezi site-ul &rarr;
            </a>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Ieșire
            </button>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        {canViewMembers || canModerate ? (
          <div className="border-t border-slate-100 bg-slate-50/50">
            <div className="mx-auto flex max-w-7xl items-center space-x-1 overflow-x-auto px-5 py-2 sm:px-8 text-nowrap">
              {canModerate && <button
                type="button"
                onClick={() => setActiveSection('requests')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeSection === 'requests'
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                <CreditCard className="h-4 w-4" />
                Cereri Plată
              </button>}

              {isAdmin && <button
                type="button"
                onClick={() => setActiveSection('verifications')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeSection === 'verifications'
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Dosare Verificare
              </button>}

              {(isAdmin || isSecondaryAdmin || regionalRole) && <button
                type="button"
                onClick={() => setActiveSection('profiles')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeSection === 'profiles'
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                <Users className="h-4 w-4" />
                Tabel Membri
              </button>}

              {isAdmin && <button
                type="button"
                onClick={() => setActiveSection('members')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeSection === 'members'
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                <Users className="h-4 w-4" />
                Roluri & Admin
              </button>}

              {isAdmin && <button
                type="button"
                onClick={() => setActiveSection('magazine')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeSection === 'magazine'
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                <Newspaper className="h-4 w-4" />
                Revistă
              </button>}

              {isAdmin && <button
                type="button"
                onClick={() => setActiveSection('moderation')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeSection === 'moderation'
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                <ShieldAlert className="h-4 w-4" />
                Moderare
              </button>}

              {isAdmin && <button
                type="button"
                onClick={() => setActiveSection('points')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeSection === 'points'
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                <Gift className="h-4 w-4" />
                Marketplace
              </button>}

              {isAdmin && <button
                type="button"
                onClick={() => setActiveSection('invitations')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeSection === 'invitations'
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                <Send className="h-4 w-4" />
                Invitații
              </button>}

              {isAdmin && <button
                type="button"
                onClick={() => setActiveSection('system')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeSection === 'system'
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                <Activity className="h-4 w-4" />
                Sistem
              </button>}
            </div>
          </div>
        ) : null}
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8">
        {/* Title and Role info */}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Centru de Control</p>
          <h1 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">
            {isAdmin ? 'Panou Administrator Blue Card' : 'Panou de Lucru'}
          </h1>
          {!isAdmin && (
            <p className="mt-1 text-sm text-slate-600">
              {regionalRole?.county
                ? `Reprezentant zonal pentru județul ${regionalRole.county}`
                : 'Moderator conținut'}
            </p>
          )}
        </div>

        {/* Admin Content based on active section */}
        {isAdmin && (
          <>
            {activeSection === 'requests' && (
              <div className="space-y-6">
                <RequestsTable />
              </div>
            )}

            {activeSection === 'verifications' && (
              <div className="space-y-6">
                <BlueCardReviewCard />
              </div>
            )}

            {activeSection === 'profiles' && (
              <div className="space-y-6">
                <ProfilesTable currentUserId={currentUserId} />
              </div>
            )}

            {activeSection === 'members' && (
              <div className="space-y-8">
                <UserAccessCard currentUserId={currentUserId} />
                <MembersCard />
              </div>
            )}

            {activeSection === 'moderation' && (
              <div className="space-y-6">
                <ModerationCard />
              </div>
            )}

            {activeSection === 'magazine' && <MagazineReviewCard />}

            {activeSection === 'points' && (
              <div className="space-y-6">
                <PointsMarketplaceCard />
              </div>
            )}

            {activeSection === 'invitations' && (
              <MeetingInvitationsCard />
            )}

            {activeSection === 'system' && (
              <div className="space-y-8">
                <MetricCards />
                <TestEmailCard />
              </div>
            )}
          </>
        )}

        {/* Non-admin roles view */}
        {!isAdmin && (
          <div className="space-y-8">
            {(canViewMembers && activeSection === 'profiles') && (
              <MembersCard
                allowedCounty={regionalRole?.county ?? undefined}
                readOnly
              />
            )}
            {canModerate && activeSection === 'moderation' && <ModerationCard />}
          </div>
        )}
      </main>
    </div>
  );
}

