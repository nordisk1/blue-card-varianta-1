import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { 
  ArrowLeft, Heart, MapPin, Share2, 
  User, Loader2, AlertCircle, Megaphone, Check
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { MagazineArticle } from '@/types/magazine';

export default function ArticlePage({ slug }: { slug: string }) {
  const [article, setArticle] = useState<MagazineArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadArticle() {
      if (!slug) {
        setLoading(false);
        return;
      }
      
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('magazine_articles')
          .select('*')
          .eq('slug', slug)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setArticle(data as MagazineArticle);
          const liked = JSON.parse(localStorage.getItem('bluecard_magazine_likes') || '[]').includes(data.id);
          setIsLiked(liked);
        }
      } catch (err) {
        console.error('Error loading article:', err);
      } finally {
        setLoading(false);
      }
    }
    void loadArticle();
  }, [slug]);

  const handleLike = () => {
    if (!article) return;
    const likes = JSON.parse(localStorage.getItem('bluecard_magazine_likes') || '[]');
    const nextLikes = isLiked
      ? likes.filter((id: string) => id !== article.id)
      : [...likes, article.id];
      
    localStorage.setItem('bluecard_magazine_likes', JSON.stringify(nextLikes));
    setIsLiked(!isLiked);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: article?.title,
          text: article?.lead,
          url: window.location.href,
        });
            } catch {
        // Utilizatorul a anulat distribuirea
      }
    } else {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-slate-50 px-5 text-center">
        <AlertCircle className="h-12 w-12 text-slate-300" />
        <h1 className="mt-4 text-xl font-bold text-slate-900">Articolul nu a fost găsit</h1>
        <Link to="/revista" className="mt-6 inline-flex items-center gap-2 font-semibold text-brand-700 underline">
          <ArrowLeft className="h-4 w-4" /> Înapoi la revistă
        </Link>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{article.title} | Revista Blue Card</title>
        <meta name="description" content={article.lead} />
        <meta property="og:title" content={article.title} />
        <meta property="og:description" content={article.lead} />
        {article.image_url && <meta property="og:image" content={article.image_url} />}
      </Helmet>

      <div className="min-h-screen bg-white font-sans text-slate-900 antialiased">
        <main className="pt-24 pb-16">
          <article className="mx-auto max-w-4xl px-5 sm:px-8">
            <header className="mb-8">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                  article.category === 'reportage' ? 'bg-amber-100 text-amber-700' :
                  article.category === 'advertorial' ? 'bg-purple-100 text-purple-700' :
                  'bg-blue-100 text-blue-700'
                }`}>
                  {article.category}
                </span>
                {article.is_sponsored && (
                  <span className="flex items-center gap-1 rounded-full bg-purple-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                    <Megaphone className="h-3 w-3" /> Advertorial
                  </span>
                )}
              </div>

              <h1 className="text-3xl font-black leading-tight text-slate-900 sm:text-4xl lg:text-5xl">
                {article.title}
              </h1>

              <p className="mt-6 text-lg font-medium leading-relaxed text-slate-600">
                {article.lead}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-6 border-y border-slate-100 py-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <User className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{article.author_name}</p>
                    <p className="text-xs text-slate-500">
                      {article.author_role} · {new Date(article.created_at).toLocaleDateString('ro-RO')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button 
                    onClick={handleLike} 
                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${
                      isLiked ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                    {isLiked ? 'Apreciat' : 'Apreciază'}
                  </button>
                  <button 
                    onClick={handleShare} 
                    className="flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 transition"
                  >
                    {copied ? <Check className="h-4 w-4 text-green-600" /> : <Share2 className="h-4 w-4" />}
                    {copied ? 'Link copiat' : 'Distribuie'}
                  </button>
                </div>
              </div>
            </header>

            {article.image_url && (
              <div className="relative mb-10 overflow-hidden rounded-3xl shadow-xl">
                <img src={article.image_url} alt={article.title} className="w-full object-cover max-h-[500px]" />
                {article.site_location && (
                  <div className="absolute bottom-6 left-6 flex items-center gap-2 rounded-full bg-black/50 px-4 py-2 text-xs font-bold text-white backdrop-blur-md">
                    <MapPin className="h-3.5 w-3.5 text-brand-400" />
                    {article.site_location} {article.county && `· ${article.county}`}
                  </div>
                )}
              </div>
            )}

            <div className="prose prose-slate prose-lg max-w-none prose-headings:font-black prose-a:text-brand-700">
              {article.content.split('\n\n').map((para, i) => (
                <p key={i} className="mb-6 leading-relaxed text-slate-700">
                  {para}
                </p>
              ))}
            </div>

            {article.media && article.media.length > 0 && (
              <section className="mt-10" aria-labelledby="reporter-media-title">
                <h2 id="reporter-media-title" className="text-xl font-bold text-slate-900">
                  Fotografii și materiale video
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {article.media.map((item, index) => (
                    <figure
                      key={`${item.url}-${index}`}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950"
                    >
                      {item.type === 'video' ? (
                        <video
                          src={item.url}
                          controls
                          preload="metadata"
                          playsInline
                          className="max-h-[32rem] w-full bg-black"
                          aria-label={item.caption || `Videoclip articol ${index + 1}`}
                        />
                      ) : (
                        <img
                          src={item.url}
                          alt={item.caption || `${article.title}, fotografie ${index + 1}`}
                          loading="lazy"
                          className="aspect-[4/3] w-full object-cover"
                        />
                      )}
                      {item.caption && (
                        <figcaption className="bg-white px-4 py-3 text-sm text-slate-600">
                          {item.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </section>
            )}
          </article>
        </main>
      </div>
    </>
  );
}
