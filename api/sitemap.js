const escapeXml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

async function fetchRows(table, select, filters = '') {
  const baseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const apiKey =
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY;
  if (!baseUrl || !apiKey) return [];

  const response = await fetch(
    `${baseUrl}/rest/v1/${table}?select=${encodeURIComponent(select)}${filters}`,
    {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
      },
    },
  );
  if (!response.ok) return [];
  return response.json();
}

const url = (path, lastmod, priority = '0.6') =>
  `<url><loc>${escapeXml(`https://www.bluecard.ro${path}`)}</loc>${lastmod ? `<lastmod>${new Date(lastmod).toISOString().slice(0, 10)}</lastmod>` : ''}<changefreq>weekly</changefreq><priority>${priority}</priority></url>`;

export default async function handler(_request, response) {
  const [profiles, questions, posts, listings, articles] = await Promise.all([
    fetchRows('profiles', 'slug,updated_at', '&profile_completed=eq.true&slug=not.is.null&order=updated_at.desc&limit=10000'),
    fetchRows('community_questions', 'id,created_at', '&order=created_at.desc&limit=10000'),
    fetchRows('feed_posts', 'id,created_at', '&order=created_at.desc&limit=10000'),
    fetchRows('marketplace_products', 'id,created_at', '&order=created_at.desc&limit=10000'),
    fetchRows('magazine_articles', 'slug,created_at', '&status=eq.approved&order=created_at.desc&limit=10000'),
  ]);

  const urls = [
    url('/', null, '1.0'),
    url('/feed', null, '0.9'),
    url('/marketplace', null, '0.9'),
    url('/revista', null, '0.9'),
    url('/comunitate/intrebari', null, '0.9'),
    url('/verificare-meserias', null, '0.9'),
    url('/verificare-firme-constructii', null, '0.9'),
    url('/verificare-diriginte-santier', null, '0.8'),
    url('/cum-functioneaza-verificarea', null, '0.8'),
    url('/intrebari-frecvente', null, '0.7'),
    url('/suport', null, '0.7'),
    ...profiles.filter((row) => row.slug).map((row) => url(`/profil/${row.slug}`, row.updated_at, '0.7')),
    ...questions.map((row) => url(`/comunitate/intrebari/${row.id}`, row.created_at, '0.7')),
    ...posts.map((row) => url(`/feed/${row.id}`, row.created_at, '0.7')),
    ...listings.map((row) => url(`/marketplace/${row.id}`, row.created_at, '0.7')),
    ...articles.filter((row) => row.slug).map((row) => url(`/revista/${row.slug}`, row.created_at, '0.8')),
  ];

  response.setHeader('Content-Type', 'application/xml; charset=utf-8');
  response.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  response.status(200).send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
}
