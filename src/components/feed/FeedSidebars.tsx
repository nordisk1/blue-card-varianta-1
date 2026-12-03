import { ArrowUpRight, BadgeCheck, BookOpen, Building2, CircleHelp, House, MapPin, Newspaper, Store, Users } from 'lucide-react';
import { feedPhotoUrl } from '@/lib/feed-photos';
import { listingPhotoUrl } from '@/lib/marketplace-photos';
import type { FeedItem } from '@/types/feed';
import { formatPrice } from '@/types/marketplace';

const links = [
  { href: '/', label: 'Acasă', icon: House },
  { href: '/cont', label: 'Contul meu', icon: Users },
  { href: '/blue-card', label: 'Blue Card', icon: BadgeCheck },
  { href: '/feed', label: 'Flux comunitate', icon: Newspaper },
  { href: '/comunitate/intrebari', label: 'Întrebări și răspunsuri', icon: CircleHelp },
  { href: '/marketplace', label: 'Marketplace', icon: Store },
  { href: '/sindicat', label: 'Sindicat Virtual', icon: Building2 },
  { href: '/exemple-profile', label: 'Profile demonstrative', icon: BookOpen },
];

export function FeedNavigationSidebar() {
  return (
    <aside>
      <nav aria-label="Funcțiile site-ului" className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:p-4">
        <h2 className="px-3 py-2 text-xs font-bold uppercase tracking-widest text-slate-500">Navigare</h2>
        <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
          {links.map(({ href, label, icon: Icon }) => (
            <a
              key={href}
              href={href}
              aria-current={href === '/feed' ? 'page' : undefined}
              className={`flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${
                href === '/feed'
                  ? 'bg-brand-50 text-brand-800'
                  : 'text-slate-700 hover:bg-slate-50 hover:text-brand-800'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </a>
          ))}
        </div>
      </nav>

      <section className="mt-4 hidden rounded-2xl border border-brand-100 bg-brand-900 p-5 text-white shadow-sm lg:block">
        <p className="text-xs font-bold uppercase tracking-widest text-brand-100">Comunitatea Blue Card</p>
        <h2 className="mt-2 text-lg font-bold">Profil, portofoliu și oportunități</h2>
        <p className="mt-2 text-sm leading-relaxed text-brand-100">
          Descoperă cum arată profilele și postările demonstrative.
        </p>
        <a
          href="/exemple-profile"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white underline underline-offset-4"
        >
          Vezi exemplele
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </section>
    </aside>
  );
}

export function BlueCardHighlightsSidebar({ items }: { items: FeedItem[] }) {
  return (
    <aside>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <BadgeCheck className="h-5 w-5 text-brand-700" />
          <h2 className="font-bold text-slate-900">Blue Card și Sindicat</h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          Postări și anunțuri de la membrii Blue Card. Abonamentul Sindicatului Virtual include beneficiile Blue Card.
        </p>

        {items.length > 0 ? (
          <div className="mt-4 space-y-3">
            {items.slice(0, 6).map((item) => {
              const isPost = item.kind === 'post';
              const title = isPost ? item.post.title : item.product.title;
              const author = isPost ? item.post.author_name : item.seller?.full_name ?? 'Membru Blue Card';
              const slug = isPost ? item.post.author_slug : item.seller?.slug;
              const image = isPost ? item.post.photos[0] : item.product.photos[0];
              const imageUrl = image
                ? isPost
                  ? feedPhotoUrl(image)
                  : listingPhotoUrl(image)
                : null;
              const detail = isPost
                ? item.post.body
                : `${formatPrice(item.product.price)} · ${item.product.city ?? item.product.address}`;

              return (
                <article key={item.key} className="overflow-hidden rounded-xl border border-slate-200">
                  {imageUrl && <img src={imageUrl} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />}
                  <div className="p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                      {isPost ? 'Postare' : 'Marketplace'}
                    </p>
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold text-slate-900">{title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">{detail}</p>
                    <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">
                      {isPost ? <Newspaper className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                      {slug ? (
                        <a href={`/profil/${slug}`} className="truncate font-semibold text-brand-700 hover:underline">
                          {author}
                        </a>
                      ) : (
                        <span className="truncate">{author}</span>
                      )}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-600">
            Nu sunt încă postări sau anunțuri publice de la membri Blue Card. Vezi exemplele demonstrative din centru.
          </p>
        )}

        <a
          href="/sindicat"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-900"
        >
          Despre Sindicatul Virtual
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </section>
    </aside>
  );
}
