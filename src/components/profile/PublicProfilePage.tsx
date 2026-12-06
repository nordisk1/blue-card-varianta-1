import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MapPin, Phone, Wrench, Calendar, Briefcase, ArrowLeft, AlertCircle, BadgeCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/use-auth';
import type { Profile, PortfolioWorkWithPhotos } from '@/types/profile';
import BrandLogo from '@/components/layout/BrandLogo';
import ReviewsSection from '@/components/reviews/ReviewsSection';
import ReputationCard from '@/components/profile/ReputationCard';
import ProfileEditModal, { type ProfileQuickEdits } from '@/components/profile/ProfileEditModal';
import ProfileInfoItem from '@/components/profile/ProfileInfoItem';
import CompanyPresentation from '@/components/profile/CompanyPresentation';
import ProfileAvatar from '@/components/profile/ProfileAvatar';
import AvatarUploadButton from '@/components/profile/AvatarUploadButton';
import ProfileCardPanel from '@/components/blue-card/ProfileCardPanel';
import { COMPANY_TYPE_LABELS } from '@/types/profile';

export default function PublicProfilePage({ slug }: { slug: string }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [works, setWorks] = useState<PortfolioWorkWithPhotos[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [editing, setEditing] = useState(false);
  const { user, loading: authLoading } = useAuth();
  const { search } = useLocation();
  const readOnlyPreview =
    new URLSearchParams(search).get('preview') === '1';

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setNotFound(false);
      setLoadError('');
      setProfile(null);
      setIsSuperAdmin(false);

      let admin = false;
      if (!readOnlyPreview && user?.email?.toLowerCase() === 'nordiskgrup@gmail.com') {
        const { data, error } = await supabase.rpc('is_full_admin');
        if (cancelled) return;
        if (error) {
          setLoadError('Accesul administratorului nu a putut fi verificat. Reîncarcă pagina.');
          setLoading(false);
          return;
        }
        admin = data === true;
      }

      const { data: profileData, error: profileError } = await supabase
        .from(admin ? 'profiles' : 'public_profiles')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();

      if (cancelled) return;

      if (profileError) {
        setLoadError('Profilul nu a putut fi încărcat. Reîncarcă pagina.');
        setLoading(false);
        return;
      }
      if (!profileData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const p = profileData as Profile;
      setProfile(p);
      setIsSuperAdmin(admin);

      const { data: worksData } = await supabase
        .from('portfolio_works')
        .select('*')
        .eq('user_id', p.user_id)
        .order('position', { ascending: true });

      const workIds = (worksData ?? []).map((w) => w.id);
      let photos: { id: string; work_id: string; storage_path: string; position: number; user_id: string; created_at: string }[] = [];
      if (workIds.length > 0) {
        const { data: photoData } = await supabase
          .from('portfolio_photos')
          .select('*')
          .in('work_id', workIds)
          .order('position', { ascending: true });
        photos = photoData ?? [];
      }

      const photosByWork = new Map<string, typeof photos>();
      for (const photo of photos) {
        const group = photosByWork.get(photo.work_id) ?? [];
        group.push(photo);
        photosByWork.set(photo.work_id, group);
      }
      const worksWithPhotos: PortfolioWorkWithPhotos[] = (worksData ?? []).map((work) => ({
        ...work,
        photos: photosByWork.get(work.id) ?? [],
      }));

      setWorks(worksWithPhotos);
      setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [slug, authLoading, user?.id, user?.email, readOnlyPreview]);

  // SEO: update document title and meta tags
  useEffect(() => {
    if (!profile) return;

    const isCompany = profile.account_category === 'company';
    const companyTypeLabel = profile.company_type ? COMPANY_TYPE_LABELS[profile.company_type] : 'Firmă';
    const title = `${profile.full_name} — ${isCompany ? companyTypeLabel : profile.profession ?? 'Meseriaș'} | Blue Card`;
    const description = profile.bio
      ? profile.bio
      : `${profile.full_name}, ${isCompany ? 'firmă' : 'meseriaș'} din ${profile.county}${profile.city ? ', ' + profile.city : ''}. Vezi portofoliul de lucrări pe Blue Card.`;

    document.title = title;

    const setMeta = (name: string, content: string) => {
      let tag = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (!tag) {
        tag = document.createElement('meta');
        tag.name = name;
        document.head.appendChild(tag);
      }
      tag.content = content;
    };

    const setMetaProperty = (property: string, content: string) => {
      let tag = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.content = content;
    };

    setMeta('description', description);
    setMeta('robots', 'index, follow, max-snippet:-1, max-image-preview:large');
    setMetaProperty('og:title', title);
    setMetaProperty('og:description', description);
    setMetaProperty('og:type', 'profile');
    setMetaProperty('og:url', `${window.location.origin}/profil/${profile.slug}`);
    setMetaProperty('og:image', 'https://images.pexels.com/photos/39970082/pexels-photo-39970082.jpeg?auto=compress&cs=tinysrgb&w=1200&h=630&fit=crop');
    setMeta('twitter:title', title);
    setMeta('twitter:description', description);
    setMeta('twitter:image', 'https://images.pexels.com/photos/39970082/pexels-photo-39970082.jpeg?auto=compress&cs=tinysrgb&w=1200&h=630&fit=crop');

    // JSON-LD structured data for Google
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': isCompany ? 'Organization' : 'Person',
      name: profile.full_name,
      telephone: profile.phone,
      address: {
        '@type': 'PostalAddress',
        addressRegion: profile.county,
        addressLocality: profile.city ?? profile.county,
        ...(profile.address ? { streetAddress: profile.address } : {}),
      },
      ...(profile.bio ? { description: profile.bio } : {}),
      ...(profile.profession ? { jobTitle: profile.profession } : {}),
      ...(profile.email ? { email: profile.email } : {}),
      ...(profile.website ? { sameAs: [profile.website] } : {}),
      ...(profile.founded_year ? { foundingDate: String(profile.founded_year) } : {}),
      url: `${window.location.origin}/profil/${profile.slug}`,
    };

    let scriptTag = document.getElementById('profile-jsonld') as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.id = 'profile-jsonld';
      scriptTag.type = 'application/ld+json';
      document.head.appendChild(scriptTag);
    }
    scriptTag.textContent = JSON.stringify(structuredData);

    return () => {
      document.title = 'Blue Card România – Verificarea profesioniștilor în construcții';
    };
  }, [profile]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-fb-bg">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-700" />
      </div>
    );
  }

  if (notFound || loadError || !profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-fb-bg px-5 text-center">
        <AlertCircle className="h-12 w-12 text-slate-300" />
        <h1 className="mt-4 text-xl font-bold text-slate-900">{loadError ? 'Profilul nu a putut fi încărcat' : 'Profilul nu a fost găsit'}</h1>
        <p className="mt-2 text-sm text-slate-600">{loadError || 'Este posibil ca profilul să nu mai existe.'}</p>
        <a
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Înapoi la site
        </a>
      </div>
    );
  }

  const isCompany = profile.account_category === 'company';
  const isOwner = !readOnlyPreview && user?.id === profile.user_id;
  const handleAvatarChange = (avatarUrl: string) => {
    setProfile((prev) => (prev ? { ...prev, avatar_url: avatarUrl } : prev));
  };

  return (
    <div className="min-h-screen bg-fb-bg font-sans text-fb-text-main antialiased">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5 sm:px-8">
          <BrandLogo className="text-slate-900" />
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Înapoi la site
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
        {readOnlyPreview && (
          <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800">
            Profil recomandat · vizualizare informativă, fără opțiuni de editare,
            apreciere sau recenzie.
          </div>
        )}
        {isCompany ? (
          <CompanyPresentation
            profile={profile}
            canEdit={isOwner}
            readOnly={readOnlyPreview}
            onEdit={() => setEditing(true)}
            onAvatarChange={handleAvatarChange}
          />
        ) : (
          <section className="rounded-lg bg-fb-card p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold uppercase tracking-widest text-brand-700">Profil meseriaș</p>
                {profile.blue_card_active && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Profil Blue Card verificat
                  </span>
                )}
              </div>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-brand-700 hover:text-brand-700"
                >
                  Editează profilul
                </button>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-5">
              <ProfileAvatar avatarUrl={profile.avatar_url} name={profile.full_name} size="md" />
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold leading-[1.2] text-fb-text-main sm:text-3xl">
                  {profile.full_name}
                </h1>
                <p className="mt-2 text-[15px] text-fb-text-sec">
                  {profile.profession}
                  {' · '}
                  {profile.county}
                  {profile.city ? `, ${profile.city}` : ''}
                </p>
                {isOwner && (
                  <div className="mt-3">
                    <AvatarUploadButton
                      userId={profile.user_id}
                      variant="light"
                      buttonLabel={profile.avatar_url ? 'Schimbă poza de profil' : 'Adaugă poză de profil'}
                      onUploaded={handleAvatarChange}
                    />
                  </div>
                )}
              </div>
            </div>

            {profile.bio && (
              <p className="mt-4 text-[15px] leading-normal text-fb-text-main">{profile.bio}</p>
            )}

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <ProfileInfoItem icon={<Phone className="h-4 w-4" />} label="Telefon" value={profile.phone} />
              <ProfileInfoItem icon={<MapPin className="h-4 w-4" />} label="Județ" value={profile.county} />
              {profile.city && <ProfileInfoItem icon={<MapPin className="h-4 w-4" />} label="Localitate" value={profile.city} />}
              {profile.age && (
                <ProfileInfoItem icon={<Calendar className="h-4 w-4" />} label="Vârstă" value={`${profile.age} ani`} />
              )}
              {profile.profession && (
                <ProfileInfoItem icon={<Wrench className="h-4 w-4" />} label="Meserie" value={profile.profession} />
              )}
            </div>
          </section>
        )}

        <div className="mt-8">
          <ReputationCard
            userId={profile.user_id}
            showLikeButton={!readOnlyPreview}
            readOnly={readOnlyPreview}
          />
        </div>

        {editing && !readOnlyPreview && (
          <ProfileEditModal
            profile={profile}
            onClose={() => setEditing(false)}
            onSaved={(edits: ProfileQuickEdits) => {
              setProfile((prev) => (prev ? { ...prev, ...edits } : prev));
              setEditing(false);
            }}
          />
        )}

        {!readOnlyPreview && (
          <ReviewsSection
            sellerId={profile.user_id}
            sellerName={profile.full_name}
            accountCategory={profile.account_category}
            companyType={profile.company_type}
          />
        )}

        {(isSuperAdmin || (profile.blue_card_active && isOwner)) && (
          <div className="mt-8">
            <ProfileCardPanel profile={profile} canPrint={isSuperAdmin} />
          </div>
        )}

        {/* Portfolio */}
        {(works.length > 0 || (isCompany && profile.company_type === 'construction_company')) && (
          <section className="mt-8">
            <div className="flex items-center gap-3">
              <Briefcase className="h-6 w-6 text-brand-700" />
              <h2 className="text-2xl font-bold leading-[1.2] text-slate-900">
                {isCompany && profile.company_type === 'construction_company' ? 'Lucrări executate' : 'Portofoliu'} ({works.length} lucrări)
              </h2>
            </div>

            {works.length > 0 ? (
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                {works.map((work) => (
                <article
                  key={work.id}
                  className="overflow-hidden rounded-lg bg-fb-card shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="grid grid-cols-3 gap-0.5">
                    {work.photos.slice(0, 3).map((photo) => {
                      const { data: urlData } = supabase.storage
                        .from('portfolio-photos')
                        .getPublicUrl(photo.storage_path);
                      return (
                        <img
                          key={photo.id}
                          src={urlData.publicUrl}
                          alt={`${work.title} — poză`}
                          className="aspect-square w-full object-cover"
                        />
                      );
                    })}
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-slate-900">{work.title}</h3>
                    <p className="mt-1 text-sm font-semibold text-brand-700">{work.work_type}</p>
                    {work.address && (
                      <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {work.address}
                      </p>
                    )}
                    {work.description && (
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{work.description}</p>
                    )}
                    {work.photos.length > 3 && (
                      <p className="mt-3 text-xs text-slate-400">
                        +{work.photos.length - 3} {work.photos.length - 3 === 1 ? 'poză' : 'poze'} suplimentare
                      </p>
                    )}
                  </div>
                </article>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
                {isOwner
                  ? 'Adaugă lucrările executate din panoul contului pentru a le prezenta aici.'
                  : 'Nu au fost adăugate încă lucrări în portofoliu.'}
              </p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
