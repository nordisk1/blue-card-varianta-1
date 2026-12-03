import { useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  FileText,
  Globe,
  Mail,
  MapPin,
  Phone,
  Pencil,
  GraduationCap,
  Package,
  UserRound,
  BadgeCheck,
} from 'lucide-react';
import type { Profile } from '@/types/profile';
import { COMPANY_TYPE_LABELS } from '@/types/profile';
import { supabase } from '@/lib/supabase';
import { feedPhotoUrl } from '@/lib/feed-photos';
import { listingPhotoUrl } from '@/lib/marketplace-photos';
import { formatPrice } from '@/types/marketplace';
import ProfileInfoItem from '@/components/profile/ProfileInfoItem';
import ProfileAvatar from '@/components/profile/ProfileAvatar';
import AvatarUploadButton from '@/components/profile/AvatarUploadButton';

interface CompanyProduct {
  id: string;
  title: string;
  description: string;
  price: number;
  photos: string[];
  city: string | null;
}

interface CoursePost {
  id: string;
  title: string;
  body: string;
  photos: string[];
  created_at: string;
}

interface CompanyPresentationProps {
  profile: Profile;
  canEdit: boolean;
  readOnly?: boolean;
  onEdit: () => void;
  onAvatarChange: (avatarUrl: string) => void;
}

export default function CompanyPresentation({
  profile,
  canEdit,
  readOnly = false,
  onEdit,
  onAvatarChange,
}: CompanyPresentationProps) {
  const [products, setProducts] = useState<CompanyProduct[]>([]);
  const [courses, setCourses] = useState<CoursePost[]>([]);
  const [showcaseStatus, setShowcaseStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const typeLabel = profile.company_type ? COMPANY_TYPE_LABELS[profile.company_type] : 'Firmă';
  const location = profile.city ? `${profile.city}, ${profile.county}` : profile.county;
  const services = profile.services ?? [];
  const websiteHost = profile.website ? safeHostname(profile.website) : null;
  const companyType = profile.company_type;

  useEffect(() => {
    let cancelled = false;
    setProducts([]);
    setCourses([]);
    setShowcaseStatus('loading');
    const loadShowcase = async () => {
      try {
        if (companyType === 'materials_supplier') {
          const { data, error } = await supabase
            .from('marketplace_products')
            .select('id, title, description, price, photos, city')
            .eq('seller_id', profile.user_id)
            .eq('listing_type', 'company_showcase')
            .order('created_at', { ascending: false })
            .limit(6);
          if (error) throw error;
          if (!cancelled) setProducts((data ?? []) as CompanyProduct[]);
        } else if (companyType === 'course_provider') {
          const { data, error } = await supabase
            .from('feed_posts')
            .select('id, title, body, photos, created_at')
            .eq('author_id', profile.user_id)
            .eq('category', 'course')
            .order('created_at', { ascending: false })
            .limit(6);
          if (error) throw error;
          if (!cancelled) setCourses((data ?? []) as CoursePost[]);
        }
        if (!cancelled) setShowcaseStatus('ready');
      } catch {
        if (!cancelled) setShowcaseStatus('error');
      }
    };

    void loadShowcase();
    return () => {
      cancelled = true;
    };
  }, [companyType, profile.user_id]);

  const servicesHeading = companyType === 'materials_supplier'
    ? 'Produse și materiale oferite'
    : companyType === 'course_provider'
      ? 'Servicii de formare'
      : 'Servicii de construcții';
  const servicesIcon = companyType === 'materials_supplier'
    ? <Package className="h-5 w-5 text-brand-700" />
    : companyType === 'course_provider'
      ? <GraduationCap className="h-5 w-5 text-brand-700" />
      : <CheckCircle2 className="h-5 w-5 text-brand-700" />;

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl bg-brand-900 text-white shadow-lg">
        <div className="p-6 sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <ProfileAvatar avatarUrl={profile.avatar_url} name={profile.full_name} size="lg" />
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-100">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {typeLabel}
                </span>
                {profile.blue_card_active && (
                  <span className="ml-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-bold text-emerald-100">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Companie verificată
                  </span>
                )}
              </div>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-brand-900"
              >
                <Pencil className="h-4 w-4" />
                Editează profilul
              </button>
            )}
          </div>

          <h1 className="mt-6 text-3xl font-bold leading-[1.2] sm:text-5xl">{profile.full_name}</h1>
          <p className="mt-3 flex items-center gap-2 text-base text-brand-100">
            <MapPin className="h-4 w-4" />
            {location}
            {profile.founded_year && <span>· Din {profile.founded_year}</span>}
          </p>
          {profile.blue_card_active && !readOnly && (
            <a
              href="#solicitare-colaborare"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              Solicită o colaborare
            </a>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            {canEdit && (
              <AvatarUploadButton
                userId={profile.user_id}
                variant="dark"
                buttonLabel={profile.avatar_url ? 'Schimbă poza de profil' : 'Adaugă poză de profil'}
                onUploaded={onAvatarChange}
              />
            )}
            {!readOnly && <a
              href={`tel:${profile.phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-900 transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <Phone className="h-4 w-4" />
              Sună acum
            </a>}
            {profile.email && !readOnly && (
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <Mail className="h-4 w-4" />
                Trimite email
              </a>
            )}
            {profile.website && websiteHost && !readOnly && (
              <a
                href={profile.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <Globe className="h-4 w-4" />
                {websiteHost}
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold leading-[1.2] text-slate-900">
              {companyType === 'course_provider' ? 'Despre furnizorul de cursuri' : 'Despre noi'}
            </h2>
            <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-slate-600">
              {profile.bio ?? (companyType === 'course_provider'
                ? 'Furnizorul nu a adăugat încă o prezentare.'
                : 'Firma nu a adăugat încă o prezentare.')}
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="flex items-center gap-2 text-xl font-bold leading-[1.2] text-slate-900">
              {servicesIcon}
              {servicesHeading}
            </h2>
            {services.length > 0 ? (
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {services.map((service) => (
                  <li
                    key={service}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800"
                  >
                    <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-brand-700" />
                    {service}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-slate-600">
                {canEdit ? 'Adaugă serviciile sau ofertele în editarea profilului.' : 'Nu au fost adăugate încă.'}
              </p>
            )}
          </section>

          {companyType === 'materials_supplier' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-xl font-bold leading-[1.2] text-slate-900">
                  <Package className="h-5 w-5 text-brand-700" />
                  Produse disponibile
                </h2>
                {!readOnly && <a href="/marketplace" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
                  Vezi Marketplace
                </a>}
              </div>
              {profile.blue_card_active && !readOnly && (
                <section id="solicitare-colaborare" className="scroll-mt-24 rounded-2xl border border-amber-200 bg-amber-50 p-6">
                  <h2 className="text-xl font-bold text-slate-900">Solicită colaborarea companiei</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    Folosește datele de contact afișate de compania verificată pentru a descrie proiectul,
                    locația, perioada și serviciul necesar. Blue Card nu este parte în contract.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <a href={`tel:${profile.phone.replace(/\s+/g, '')}`} className="rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white">Sună compania</a>
                    {profile.email && <a href={`mailto:${profile.email}`} className="rounded-full border border-brand-700 px-5 py-2.5 text-sm font-semibold text-brand-700">Trimite email</a>}
                  </div>
                </section>
              )}
              {showcaseStatus === 'loading' ? (
                <p className="mt-4 text-sm text-slate-500">Se încarcă produsele...</p>
              ) : showcaseStatus === 'error' ? (
                <p className="mt-4 text-sm text-red-700">Produsele nu au putut fi încărcate momentan.</p>
              ) : products.length > 0 ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {products.map((product) => (
                    <a
                      key={product.id}
                      href={readOnly ? undefined : '/marketplace'}
                      tabIndex={readOnly ? -1 : undefined}
                      aria-disabled={readOnly || undefined}
                      className="overflow-hidden rounded-xl border border-slate-200 transition-shadow hover:shadow-md"
                    >
                      {product.photos[0] && (
                        <img
                          src={listingPhotoUrl(product.photos[0])}
                          alt={product.title}
                          className="aspect-[4/3] w-full object-cover"
                          loading="lazy"
                        />
                      )}
                      <div className="p-4">
                        <h3 className="font-bold text-slate-900">{product.title}</h3>
                        <p className="mt-1 text-sm text-slate-600">{product.description}</p>
                        <p className="mt-3 font-bold text-brand-700">{formatPrice(product.price)}</p>
                        {product.city && <p className="mt-1 text-xs text-slate-500">{product.city}</p>}
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-600">
                  {canEdit
                    ? 'Adaugă produse în Marketplace pentru a le afișa aici.'
                    : 'Furnizorul nu a publicat încă produse.'}
                </p>
              )}
            </section>
          )}

          {companyType === 'course_provider' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-xl font-bold leading-[1.2] text-slate-900">
                  <GraduationCap className="h-5 w-5 text-brand-700" />
                  Cursuri și programe de formare
                </h2>
                {!readOnly && <a href="/feed?filter=course" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
                  Vezi cursurile din feed
                </a>}
              </div>
              {showcaseStatus === 'loading' ? (
                <p className="mt-4 text-sm text-slate-500">Se încarcă cursurile...</p>
              ) : showcaseStatus === 'error' ? (
                <p className="mt-4 text-sm text-red-700">Cursurile nu au putut fi încărcate momentan.</p>
              ) : courses.length > 0 ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {courses.map((course) => (
                    <article key={course.id} className="overflow-hidden rounded-xl border border-slate-200">
                      {course.photos[0] && (
                        <img
                          src={feedPhotoUrl(course.photos[0])}
                          alt={course.title}
                          className="aspect-[4/3] w-full object-cover"
                          loading="lazy"
                        />
                      )}
                      <div className="p-4">
                        <h3 className="font-bold text-slate-900">{course.title}</h3>
                        <p className="mt-2 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                          {course.body}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-600">
                  {canEdit
                    ? 'Publică o postare în categoria „Curs” din feed pentru a prezenta programele aici.'
                    : 'Furnizorul nu a publicat încă programe de formare.'}
                </p>
              )}
            </section>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-6">
          <h2 className="text-lg font-bold leading-[1.2] text-slate-900">Date de contact</h2>
          <div className="mt-5 space-y-5">
            <ProfileInfoItem icon={<Phone className="h-4 w-4" />} label="Telefon" value={profile.phone} />
            {profile.email && (
              <ProfileInfoItem icon={<Mail className="h-4 w-4" />} label="Email" value={profile.email} />
            )}
            {profile.address && (
              <ProfileInfoItem icon={<MapPin className="h-4 w-4" />} label="Sediu" value={profile.address} />
            )}
            {profile.administrator && (
              <ProfileInfoItem icon={<UserRound className="h-4 w-4" />} label="Administrator" value={profile.administrator} />
            )}
            {profile.cui && (
              <ProfileInfoItem icon={<FileText className="h-4 w-4" />} label="CUI" value={profile.cui} />
            )}
            {profile.founded_year && (
              <ProfileInfoItem icon={<CalendarDays className="h-4 w-4" />} label="Anul înființării" value={String(profile.founded_year)} />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function safeHostname(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}
