import { ArrowLeft, BadgeCheck, Briefcase, MapPin, Package, Sparkles, Users, User, FileImage } from 'lucide-react';
import BrandLogo from '@/components/layout/BrandLogo';
import { demoProfiles } from '@/data/demoProfiles';

function DemoNotice() {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
      <strong>Exemple demonstrative:</strong> profilurile, persoanele, firmele și anunțurile sunt fictive.
      Fotografiile sunt imagini ilustrative, nu dovezi ale unor lucrări sau produse reale. Aceste exemple nu
      reprezintă utilizatori înregistrați și nu permit contactarea sau cumpărarea.
    </div>
  );
}

function SiteHeader({ backHref }: { backHref: string }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <BrandLogo className="text-slate-900" />
        <a href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-900">
          <ArrowLeft className="h-4 w-4" />
          Înapoi
        </a>
      </div>
    </header>
  );
}

function ProfileTile({ slug, name, plan, profession, location, cover, avatar }: {
  slug: string;
  name: string;
  plan: string;
  profession: string;
  location: string;
  cover: string;
  avatar: string;
}) {
  return (
    <a
      href={`/exemple-profile/${slug}`}
      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative h-40 overflow-hidden bg-slate-200">
        <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
        <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-brand-800">
          {plan}
        </span>
      </div>
      <div className="p-5">
        <div className="-mt-10 mb-3 flex h-16 w-16 overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow-sm">
          <img src={avatar} alt="" loading="lazy" className="h-full w-full object-cover" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">{name}</h2>
        <p className="mt-1 text-sm text-slate-600">{profession}</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5" />
          {location}
        </p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
          Vezi profilul demonstrativ
          <Briefcase className="h-4 w-4" />
        </span>
      </div>
    </a>
  );
}

export default function DemoProfilesPage({ slug }: { slug?: string }) {
  const profile = slug ? demoProfiles.find((item) => item.slug === slug) : undefined;

  if (slug && !profile) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader backHref="/exemple-profile" />
        <main className="mx-auto max-w-3xl px-5 py-16 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Exemplul de profil nu a fost găsit</h1>
          <a href="/exemple-profile" className="mt-5 inline-block font-semibold text-brand-700">Vezi toate profilele demonstrative</a>
        </main>
      </div>
    );
  }

  if (profile) {
    return (
      <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
        <SiteHeader backHref="/exemple-profile" />
        <main className="mx-auto max-w-5xl space-y-8 px-5 py-8 sm:px-8 sm:py-12">
          <DemoNotice />
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="relative h-52 bg-slate-200 sm:h-72">
              <img src={profile.cover} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 flex items-end gap-4 sm:bottom-7 sm:left-8">
                <img
                  src={profile.avatar}
                  alt=""
                  className="h-20 w-20 rounded-2xl border-4 border-white object-cover shadow-md sm:h-24 sm:w-24"
                />
                <div className="pb-1 text-white">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold backdrop-blur">
                    <Sparkles className="h-3.5 w-3.5" />
                    {profile.accountType}
                  </span>
                  <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{profile.name}</h1>
                </div>
              </div>
            </div>
            <div className="p-5 sm:p-8">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-800">
                  <BadgeCheck className="h-4 w-4" />
                  {profile.plan}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                  <MapPin className="h-4 w-4" />
                  {profile.location}
                </span>
              </div>
              <p className="mt-5 max-w-3xl leading-relaxed text-slate-700">{profile.bio}</p>
              <div className="mt-6">
                <h2 className="font-bold text-slate-900">Servicii și specializări</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {profile.services.map((service) => (
                    <span key={service} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700">
                      {service}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Posts section with dual images */}
          <section>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
              <FileImage className="h-6 w-6 text-brand-700" />
              Postări demonstrative
            </h2>
            <div className="mt-4 grid gap-5">
              {profile.posts.map((post, index) => (
                <article key={index} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  {/* Work mode badge */}
                  <div className="flex items-center gap-3 border-b border-slate-100 p-4">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      post.workMode === 'solo' ? 'bg-blue-50 text-blue-700' : 'bg-green-50 text-green-700'
                    }`}>
                      {post.workMode === 'solo' ? <User className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                      {post.workModeLabel}
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {post.category}
                    </span>
                  </div>
                  {/* Dual image grid */}
                  <div className="grid grid-cols-2 gap-0.5 bg-slate-100">
                    <img
                      src={post.images[0]}
                      alt={`Foto 1 — ${post.title}`}
                      loading="lazy"
                      className="aspect-square w-full object-cover"
                    />
                    <img
                      src={post.images[1]}
                      alt={`Foto 2 — ${post.title}`}
                      loading="lazy"
                      className="aspect-square w-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-slate-900 leading-snug">{post.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{post.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Gallery */}
          <section>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
              <Briefcase className="h-6 w-6 text-brand-700" />
              Portofoliu demonstrativ
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {profile.gallery.map((work) => (
                <article key={work.title} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <img src={work.image} alt={`Imagine ilustrativă: ${work.title}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  <h3 className="p-4 font-semibold text-slate-900">{work.title}</h3>
                </article>
              ))}
            </div>
          </section>

          {/* Listings */}
          <section>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
              <Package className="h-6 w-6 text-brand-700" />
              Anunțuri demonstrative
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {profile.listings.map((listing) => (
                <article key={listing.title} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="relative">
                    <img src={listing.image} alt={`Imagine ilustrativă: ${listing.title}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                    <span className="absolute left-3 top-3 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold text-white">
                      {listing.category}
                    </span>
                    {listing.condition && (
                      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-green-600 px-3 py-1 text-xs font-bold text-white shadow">
                        <Sparkles className="h-3 w-3" />
                        {listing.condition}
                      </span>
                    )}
                  </div>
                  <div className="p-5">
                    <p className="text-sm font-bold text-brand-700">{listing.price}</p>
                    <h3 className="mt-1 font-bold text-slate-900">{listing.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{listing.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <a href="/exemple-profile" className="inline-flex items-center gap-2 font-semibold text-brand-700 hover:text-brand-900">
            <ArrowLeft className="h-4 w-4" />
            Înapoi la toate exemplele
          </a>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <SiteHeader backHref="/" />
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-700">Blue Card · exemple</p>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Profile demonstrative</h1>
          <p className="mt-3 text-slate-600">
            Explorează exemple de profiluri, portofolii și anunțuri pentru diferite tipuri de cont.
          </p>
        </div>
        <div className="mt-8">
          <DemoNotice />
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {demoProfiles.map((item) => (
            <ProfileTile key={item.slug} {...item} />
          ))}
        </div>
      </main>
    </div>
  );
}
