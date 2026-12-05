import { ArrowRight, CheckCircle2, HelpCircle } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { seoLandingPagesBySlug } from '@/data/seo/landingPages';

const SITE_URL = 'https://www.bluecard.ro';

export default function SeoLandingPage() {
  const { pathname } = useLocation();
  const page = seoLandingPagesBySlug.get(pathname.slice(1));
  if (!page) return <Navigate to="/" replace />;

  const canonical = `${SITE_URL}/${page.slug}`;
  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: page.title,
      description: page.description,
      url: canonical,
      provider: { '@type': 'Organization', name: 'Blue Card România', url: SITE_URL },
      areaServed: { '@type': 'Country', name: 'România' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: page.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
  ];

  return (
    <>
      <Helmet>
        <title>{page.title}</title>
        <meta name="description" content={page.description} />
        <meta name="keywords" content={page.keywords.join(', ')} />
        <link rel="canonical" href={canonical} />
        <meta property="og:url" content={canonical} />
        <meta property="og:title" content={page.title} />
        <meta property="og:description" content={page.description} />
        <script type="application/ld+json">{JSON.stringify(schema)}</script>
      </Helmet>

      <main className="min-h-screen bg-fb-bg px-5 py-12 text-fb-text-main sm:px-8 sm:py-16">
        <article className="mx-auto max-w-4xl">
          <nav aria-label="Breadcrumb" className="text-[13px] text-fb-text-sec">
            <Link to="/" className="hover:text-fb-blue">Acasă</Link>
            <span aria-hidden="true"> / </span>
            <span>{page.eyebrow}</span>
          </nav>

          <header className="mt-6 rounded-lg bg-fb-card p-6 shadow-sm sm:p-10">
            <p className="text-sm font-bold uppercase tracking-widest text-fb-blue">{page.eyebrow}</p>
            <h1 className="mt-3 text-3xl font-bold leading-tight sm:text-5xl">{page.h1}</h1>
            <p className="mt-5 max-w-3xl text-lg leading-relaxed text-fb-text-sec">{page.intro}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {page.primaryCta.href.startsWith('mailto:')
                ? <a href={page.primaryCta.href} className="inline-flex items-center gap-2 rounded-md bg-fb-blue px-5 py-3 font-bold text-white hover:bg-[#166FE5]">
                    {page.primaryCta.label} <ArrowRight className="h-4 w-4" />
                  </a>
                : <Link to={page.primaryCta.href} className="inline-flex items-center gap-2 rounded-md bg-fb-blue px-5 py-3 font-bold text-white hover:bg-[#166FE5]">
                    {page.primaryCta.label} <ArrowRight className="h-4 w-4" />
                  </Link>}
              <Link to={page.secondaryCta.href} className="inline-flex items-center rounded-md bg-fb-button-secondary px-5 py-3 font-semibold text-fb-text-main hover:bg-[#D8DADF]">
                {page.secondaryCta.label}
              </Link>
            </div>
          </header>

          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="space-y-6">
              {page.sections.map((section) => (
                <section key={section.title} className="rounded-lg bg-fb-card p-6 shadow-sm">
                  <h2 className="text-xl font-bold">{section.title}</h2>
                  <p className="mt-3 text-[15px] leading-7 text-fb-text-sec">{section.body}</p>
                </section>
              ))}
            </div>
            <aside className="h-fit rounded-lg bg-fb-card p-6 shadow-sm">
              <h2 className="text-lg font-bold">Criterii informative</h2>
              <ul className="mt-4 space-y-3">
                {page.criteria.map((criterion) => (
                  <li key={criterion} className="flex items-start gap-2 text-[15px] text-fb-text-sec">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-fb-blue" />
                    {criterion}
                  </li>
                ))}
              </ul>
            </aside>
          </div>

          <section className="mt-6 rounded-lg bg-fb-card p-6 shadow-sm sm:p-8">
            <h2 className="flex items-center gap-2 text-2xl font-bold">
              <HelpCircle className="h-6 w-6 text-fb-blue" /> Întrebări frecvente
            </h2>
            <div className="mt-5 divide-y divide-slate-100">
              {page.faqs.map((faq) => (
                <details key={faq.question} className="py-4">
                  <summary className="cursor-pointer font-semibold text-fb-text-main">{faq.question}</summary>
                  <p className="mt-3 text-[15px] leading-7 text-fb-text-sec">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        </article>
      </main>
    </>
  );
}
