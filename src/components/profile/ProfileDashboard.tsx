import { useState } from 'react';
import { Edit3, MapPin, Phone, Calendar, Wrench, Building2, FileText, ShoppingBag, CreditCard, Trash2 } from 'lucide-react';
import type { Profile } from '@/types/profile';
import { COMPANY_TYPE_LABELS } from '@/types/profile';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/use-auth';
import { useMarketplaceAccess } from '@/lib/use-marketplace-access';
import PortfolioManager from '@/components/profile/PortfolioManager';
import ReputationCard from '@/components/profile/ReputationCard';
import ReviewsSection from '@/components/reviews/ReviewsSection';
import ProfileAvatar from '@/components/profile/ProfileAvatar';
import AvatarUploadButton from '@/components/profile/AvatarUploadButton';
import ProfileCardPanel from '@/components/blue-card/ProfileCardPanel';

interface ProfileDashboardProps {
  profile: Profile;
  onEditProfile: () => void;
}

export default function ProfileDashboard({ profile, onEditProfile }: ProfileDashboardProps) {
  const isCompany = profile.account_category === 'company';
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deletionError, setDeletionError] = useState('');
  const marketplace = useMarketplaceAccess();
  const { signOut } = useAuth();

  const openPublicProfile = () => {
    if (profile.slug) window.location.assign(`/profil/${profile.slug}`);
  };

  const handleProfileCardClick = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('a, button, input, select, textarea, label')) return;
    openPublicProfile();
  };

  const deleteAccount = async () => {
    if (!window.confirm(
      'Ștergi definitiv contul și profilul? Abonamentele active trebuie oprite contactând firma, iar ștergerea este disponibilă după expirarea perioadei plătite. Facturile se păstrează 5 ani.',
    )) return;
    setDeletingAccount(true);
    setDeletionError('');
    const { data, error } = await supabase.functions.invoke('delete-own-account', { body: {} });
    setDeletingAccount(false);
    if (error) {
      console.error('Solicitarea de ștergere a contului a eșuat:', error.message);
      setDeletionError('Nu am putut verifica sau șterge contul. Încearcă din nou ori contactează nordiskgrup@gmail.com.');
      return;
    }
    if (!data?.deleted) {
      setDeletionError(typeof data?.message === 'string' ? data.message : 'Contul nu a fost șters.');
      return;
    }
    if (data.cleanupWarning) window.alert(data.cleanupWarning);
    try {
      localStorage.removeItem('blue_card_pending_profile');
      localStorage.removeItem('blue_card_remember_email');
      localStorage.removeItem('blue_card_remember_me');
    } catch (storageError) {
      console.warn('Datele locale ale contului nu au putut fi eliminate complet.', storageError);
    }
    try {
      await signOut('local');
    } catch (signOutError) {
      console.error('Sesiunea locală nu a putut fi închisă după ștergerea contului.', signOutError);
    }
    window.location.assign('/');
  };

  const nextMembershipStep = !marketplace.marketplaceAccess
    ? {
        title: 'Acces Marketplace · 20 lei/lună',
        description: isCompany
          ? 'Până la 20 de anunțuri distincte pe ciclu lunar; se adaugă abonamentului firmei de 5 lei/lună.'
          : 'Până la 20 de anunțuri distincte pe ciclu lunar, valabile cât timp abonamentul este plătit.',
        href: '/solicita?plan=marketplace&checkout=1',
      }
    : !profile.blue_card_active
    ? {
        title: 'Blue Card · 100 lei/lună',
        description: 'Disponibil oricărui tip de cont după verificare și aprobare manuală.',
        href: '/blue-card',
      }
    : {
        title: 'Sindicat Virtual · 150 lei/lună',
        description: 'Blue Card, până la 20 de anunțuri pe ciclu lunar și beneficiile Sindicatului Virtual.',
        href: '/solicita?plan=unionist',
      };

  return (
    <div className="space-y-8">
      {/* Profile summary card */}
      <section
        className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition sm:p-8 ${
          profile.slug
            ? 'cursor-pointer hover:border-brand-200 hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-700/15'
            : ''
        }`}
        onClick={profile.slug ? handleProfileCardClick : undefined}
        onKeyDown={
          profile.slug
            ? (event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openPublicProfile();
                }
              }
            : undefined
        }
        role={profile.slug ? 'link' : undefined}
        tabIndex={profile.slug ? 0 : undefined}
        aria-label={profile.slug ? `Deschide profilul public ${profile.full_name}` : undefined}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-wrap items-start gap-5">
            <div className="flex w-48 shrink-0 flex-col items-center gap-2">
              <ProfileAvatar avatarUrl={avatarUrl} name={profile.full_name} size="md" />
              <AvatarUploadButton
                userId={profile.user_id}
                variant="light"
                buttonLabel={avatarUrl ? 'Schimbă poza de profil' : 'Adaugă poză de profil'}
                onUploaded={setAvatarUrl}
              />
              {marketplace.freeListingAvailable && (
                <a
                  href="/marketplace?create=1"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-3 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
                >
                  <ShoppingBag className="h-4 w-4 shrink-0" />
                  Postează gratuit
                </a>
              )}
              <a
                href={
                  marketplace.marketplaceAccess
                    ? isCompany ? '/marketplace?create=1' : '/blue-card'
                    : '/solicita?plan=marketplace&checkout=1'
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-brand-700 px-3 py-2 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
              >
                <CreditCard className="h-4 w-4 shrink-0" />
                {marketplace.marketplaceAccess
                  ? isCompany ? 'Marketplace' : 'Blue Card'
                  : 'Acces'}
              </a>
              {marketplace.status === 'error' && (
                <p role="alert" className="text-center text-xs text-red-700">
                  Nu am putut verifica accesul și disponibilitatea anunțului gratuit.
                </p>
              )}

              <div className="mt-3 w-full rounded-2xl border border-brand-200 bg-brand-50 p-3 text-left">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-700">Următorul pas</p>
                <p className="mt-1 text-sm font-bold text-slate-900">{nextMembershipStep.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{nextMembershipStep.description}</p>
                <a
                  href={nextMembershipStep.href}
                  className="mt-2 inline-flex w-full items-center justify-center rounded-full bg-brand-700 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                >
                  Vezi detalii
                </a>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-brand-700">
                {isCompany ? 'Cont firmă' : 'Cont personal'}
              </p>
              <h1 className="mt-2 text-2xl font-bold leading-[1.2] text-slate-900">{profile.full_name}</h1>
              <p className="mt-1 text-sm text-slate-500">
                {isCompany && profile.company_type
                  ? COMPANY_TYPE_LABELS[profile.company_type]
                  : profile.profession}
                {' · '}
                {profile.county}
                {profile.city ? `, ${profile.city}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onEditProfile}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-brand-700 hover:text-brand-700"
          >
            <Edit3 className="h-4 w-4" />
            Editează profilul
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <InfoRow icon={<Phone className="h-4 w-4" />} label="Telefon" value={profile.phone} />
          <InfoRow icon={<MapPin className="h-4 w-4" />} label="Județ" value={profile.county} />
          {profile.city && <InfoRow icon={<MapPin className="h-4 w-4" />} label="Localitate" value={profile.city} />}
          {!isCompany && profile.age && (
            <InfoRow icon={<Calendar className="h-4 w-4" />} label="Vârstă" value={`${profile.age} ani`} />
          )}
          {!isCompany && profile.profession && (
            <InfoRow icon={<Wrench className="h-4 w-4" />} label="Meserie" value={profile.profession} />
          )}
          {isCompany && profile.cui && (
            <InfoRow icon={<FileText className="h-4 w-4" />} label="CUI" value={profile.cui} />
          )}
          {isCompany && profile.administrator && (
            <InfoRow icon={<Building2 className="h-4 w-4" />} label="Administrator" value={profile.administrator} />
          )}
          {isCompany && profile.address && (
            <InfoRow icon={<MapPin className="h-4 w-4" />} label="Adresa sediu" value={profile.address} />
          )}
        </div>

        {profile.bio && (
          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="text-sm font-semibold text-slate-800">Despre</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{profile.bio}</p>
          </div>
        )}

        {profile.slug && (
          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="text-sm font-semibold text-slate-800">Pagină publică</p>
            <p className="mt-2 text-sm text-slate-600">
              Profilul tău este vizibil la adresa{' '}
              <a
                href={`/profil/${profile.slug}`}
                className="font-semibold text-brand-700 transition-colors hover:text-brand-800"
              >
                /profil/{profile.slug}
              </a>
            </p>
          </div>
        )}
      </section>

      {!isCompany && profile.blue_card_active && (
        <section className="flex flex-col gap-4 rounded-2xl border border-sky-200 bg-sky-50 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">Card Blue Card fizic</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">
              Solicită cardul fizic pentru 80 lei o singură dată. Dacă îl pierzi, poți declara pierderea și comanda un înlocuitor la același preț.
            </p>
          </div>
          <a
            href="/blue-card?physical=1"
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800"
          >
            Vreau cardul fizic
          </a>
        </section>
      )}

      {profile.blue_card_active && (
        <ProfileCardPanel profile={profile} canPrint={false} />
      )}

      <PortfolioManager />

      {/* Reputation, Likes & Stars */}
      <ReputationCard userId={profile.user_id} />

      {/* Reviews & Star Rating */}
      <ReviewsSection
        sellerId={profile.user_id}
        sellerName={profile.full_name}
        accountCategory={profile.account_category}
        companyType={profile.company_type}
      />

      <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <h2 className="font-bold text-red-900">Ștergerea contului</h2>
        <p className="mt-2 text-sm leading-relaxed text-red-800">
          Ștergerea este disponibilă după oprirea reînnoirii și expirarea perioadei plătite. Pentru a opri
          reînnoirea, contactează <a className="font-semibold underline" href="mailto:nordiskgrup@gmail.com">firma</a>.
          Facturile se păstrează 5 ani; copiile de siguranță pot necesita până la 30 de zile pentru eliminare.
        </p>
        {deletionError && <p role="alert" className="mt-3 text-sm font-medium text-red-900">{deletionError}</p>}
        <button type="button" onClick={() => void deleteAccount()} disabled={deletingAccount}
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60">
          <Trash2 className="h-4 w-4" />
          {deletingAccount ? 'Se verifică abonamentele...' : 'Șterge contul'}
        </button>
      </section>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
        {icon}
      </span>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="text-sm font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}
