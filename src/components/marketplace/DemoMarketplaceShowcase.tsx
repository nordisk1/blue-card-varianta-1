import { ArrowUpRight, MapPin, Package, Sparkles } from 'lucide-react';
import { demoProfiles } from '@/data/demoProfiles';

export default function DemoMarketplaceShowcase() {
  return (
    <section className="mt-10 rounded-3xl border-2 border-dashed border-amber-300 bg-amber-50/60 p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-800">Doar pentru demonstrație</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">Exemple de profile și anunțuri</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700">
            Aceste profiluri și anunțuri sunt fictive și nu fac parte din ofertele Marketplace. Fotografiile sunt ilustrative.
          </p>
        </div>
        <a
          href="/exemple-profile"
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
        >
          Toate exemplele
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {demoProfiles.map((profile) => (
          <article key={profile.slug} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Profile header */}
            <a href={`/exemple-profile/${profile.slug}`} className="flex items-center gap-4 p-4 hover:bg-slate-50">
              <img src={profile.avatar} alt="" loading="lazy" className="h-14 w-14 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-slate-900">{profile.name}</p>
                <p className="mt-0.5 text-xs font-semibold text-brand-700">{profile.plan}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3 w-3" />
                  {profile.location}
                </p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-brand-700" />
            </a>

            {/* Listings */}
            <div className="grid gap-3 border-t border-slate-100 p-4 sm:grid-cols-2">
              {profile.listings.slice(0, 2).map((listing) => (
                <div key={listing.title} className="overflow-hidden rounded-xl border border-slate-200">
                  <div className="relative">
                    <img
                      src={listing.image}
                      alt={`Imagine ilustrativă: ${listing.title}`}
                      loading="lazy"
                      className="aspect-[16/10] w-full object-cover"
                    />
                    <span className="absolute left-2 top-2 rounded-full bg-slate-950/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                      Exemplu
                    </span>
                    {listing.condition && (
                      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-green-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                        <Sparkles className="h-2.5 w-2.5" />
                        {listing.condition}
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="flex items-center gap-1 text-[11px] font-semibold text-brand-700">
                      <Package className="h-3 w-3" />
                      {listing.category}
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm font-bold text-slate-900">{listing.title}</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">{listing.price}</p>
                  </div>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
