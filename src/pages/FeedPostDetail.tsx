import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, Loader2, MessageSquare } from 'lucide-react';
import { useParams, Link } from 'react-router-dom';
import { fetchAuthors } from '@/lib/feed';
import { supabase } from '@/lib/supabase';
import { feedPhotoUrl } from '@/lib/feed-photos';
import type { FeedPost, FeedPostWithAuthor } from '@/types/feed';
import BrandLogo from '@/components/layout/BrandLogo';

export default function FeedPostDetail() {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<FeedPostWithAuthor | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!id) return;
      const { data, error } = await supabase
        .from('feed_posts')
        .select('id, author_id, category, title, body, photos, portfolio_work_id, created_at')
        .eq('id', id)
        .maybeSingle();
      if (cancelled) return;
      if (error || !data) {
        setPost(null);
        setLoading(false);
        return;
      }
      const row = data as FeedPost;
      const authors = await fetchAuthors([row.author_id]);
      const author = authors.get(row.author_id);
      if (!cancelled) {
        setPost({
          ...row,
          author_name: author?.full_name ?? 'Membru Blue Card',
          author_slug: author?.slug ?? null,
          author_company_type: author?.company_type ?? null,
          author_blue_card_active: author?.blue_card_active ?? false,
        });
        setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand-700" /></div>;
  }
  if (!post) {
    return <div className="min-h-screen bg-slate-50 p-10 text-center"><h1 className="text-xl font-bold">Postarea nu a fost găsită</h1><Link to="/feed" className="mt-4 inline-block font-semibold text-brand-700">Înapoi la feed</Link></div>;
  }

  const canonical = `https://www.bluecard.ro/feed/${post.id}`;
  return (
    <div className="min-h-screen bg-slate-50">
      <Helmet>
        <title>{post.title} | Feed Blue Card</title>
        <meta name="description" content={post.body.slice(0, 220)} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={post.title} />
        <meta property="og:description" content={post.body.slice(0, 220)} />
        <meta property="og:url" content={canonical} />
        {post.photos[0] && <meta property="og:image" content={post.portfolio_work_id ? supabase.storage.from('portfolio-photos').getPublicUrl(post.photos[0]).data.publicUrl : feedPhotoUrl(post.photos[0])} />}
      </Helmet>
      <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5"><BrandLogo /><Link to="/feed" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700"><ArrowLeft className="h-4 w-4" /> Feed</Link></div></header>
      <main className="mx-auto max-w-3xl px-5 py-10">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase text-brand-700"><MessageSquare className="h-4 w-4" /> Postare comunitate</p>
          <h1 className="mt-4 text-3xl font-bold text-slate-900">{post.title}</h1>
          {post.author_slug ? <Link to={`/profil/${post.author_slug}`} className="mt-2 block text-sm font-semibold text-brand-700">{post.author_name}</Link> : <p className="mt-2 text-sm text-slate-500">{post.author_name}</p>}
          <p className="mt-6 whitespace-pre-line leading-relaxed text-slate-700">{post.body}</p>
          {post.photos.length > 0 && <div className="mt-6 grid gap-3 sm:grid-cols-2">{post.photos.map((photo) => <img key={photo} src={post.portfolio_work_id ? supabase.storage.from('portfolio-photos').getPublicUrl(photo).data.publicUrl : feedPhotoUrl(photo)} alt={post.title} className="aspect-[4/3] w-full rounded-xl object-cover" />)}</div>}
        </article>
      </main>
    </div>
  );
}
