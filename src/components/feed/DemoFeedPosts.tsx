import { ArrowUpRight, MapPin, Newspaper, Users, User } from 'lucide-react';
import { demoProfiles } from '@/data/demoProfiles';

export default function DemoFeedPosts() {
  return (
    <section className="mt-8 rounded-3xl border-2 border-dashed border-amber-300 bg-amber-50/60 p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-800">Flux demonstrativ · fictiv</p>
          <h2 className="mt-2 flex items-center gap-2 text-2xl font-bold text-slate-900">
            <Newspaper className="h-6 w-6 text-brand-700" />
            Exemple de postări din comunitate
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700">
            Postările și imaginile de mai jos sunt doar exemple de prezentare. Nu provin de la utilizatori reali și nu
            reprezintă lucrări verificate.
          </p>
        </div>
        <a
          href="/exemple-profile"
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
        >
          Vezi profilele
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {demoProfiles.flatMap((profile) =>
          profile.posts.map((post, index) => (
            <article key={`${profile.slug}-${index}`} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {/* Author header */}
              <a href={`/exemple-profile/${profile.slug}`} className="flex items-center gap-3 p-4 hover:bg-slate-50">
                <img src={profile.avatar} alt="" loading="lazy" className="h-11 w-11 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">{profile.name}</p>
                  <p className="mt-0.5 truncate text-xs text-brand-700">{profile.plan}</p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                    <MapPin className="h-3 w-3" />
                    {profile.location}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-brand-700" />
              </a>

              {/* Dual image grid */}
              <div className="relative grid grid-cols-2 gap-0.5 bg-slate-100">
                <div className="relative">
                  <img
                    src={post.images[0]}
                    alt={`Foto 1: ${post.title}`}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                  <span className="absolute left-2 top-2 rounded-full bg-slate-950/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                    {post.category}
                  </span>
                </div>
                <div className="relative">
                  <img
                    src={post.images[1]}
                    alt={`Foto 2: ${post.title}`}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                  <span className="absolute right-2 top-2 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-950">
                    Exemplu
                  </span>
                </div>
              </div>

              {/* Work mode badge + content */}
              <div className="p-4">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                  post.workMode === 'solo'
                    ? 'bg-blue-50 text-blue-700'
                    : 'bg-green-50 text-green-700'
                }`}>
                  {post.workMode === 'solo'
                    ? <User className="h-3 w-3" />
                    : <Users className="h-3 w-3" />
                  }
                  {post.workModeLabel}
                </span>
                <h3 className="mt-3 font-bold text-slate-900 leading-snug">{post.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-3">{post.body}</p>
                <a
                  href={`/exemple-profile/${profile.slug}`}
                  className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-900"
                >
                  Profil demonstrativ
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </article>
          )),
        )}
      </div>
    </section>
  );
}
