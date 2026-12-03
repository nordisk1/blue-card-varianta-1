import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  FileWarning,
  HardHat,
  Loader2,
  Megaphone,
  MessageSquare,
  Newspaper,
  Pencil,
  PlusCircle,
  Radio,
  Search,
  ShieldCheck,
  Trash2,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import ArticleCard from '@/components/magazine/ArticleCard';
import ArticleDetailModal from '@/components/magazine/ArticleDetailModal';
import ReporterPublishModal from '@/components/magazine/ReporterPublishModal';
import { initialMagazineArticles } from '@/data/demoMagazineArticles';
import { counties } from '@/data/counties';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/use-auth';
import type { MagazineArticle, MagazineCategory } from '@/types/magazine';
import { categoryLabels, statusLabels } from '@/types/magazine';

type CategoryFilter = 'all' | MagazineCategory;

export default function Revista() {
  const { user } = useAuth();

  const [articles, setArticles] = useState<MagazineArticle[]>(initialMagazineArticles);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCounty, setSelectedCounty] = useState('');
  const [activeArticle, setActiveArticle] = useState<MagazineArticle | null>(null);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<MagazineArticle | null>(null);
  const [likedArticles, setLikedArticles] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('bluecard_magazine_likes');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  // Review workflow state
  const [isAdmin, setIsAdmin] = useState(false);
  const [myArticles, setMyArticles] = useState<MagazineArticle[]>([]);
  const [loadingMy, setLoadingMy] = useState(false);
  const [pendingReview, setPendingReview] = useState<MagazineArticle[]>([]);
  const [loadingReview, setLoadingReview] = useState(false);
  const [reviewNotesDraft, setReviewNotesDraft] = useState<Record<string, string>>({});
  const [actingId, setActingId] = useState<string | null>(null);

  // Load approved articles (public feed)
  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('magazine_articles')
        .select('*')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (!error && data) {
        const existingIds = new Set(data.map((a) => a.id));
        const combined = [
          ...(data as MagazineArticle[]),
          ...initialMagazineArticles.filter((item) => !existingIds.has(item.id)),
        ];
        setArticles(combined);
      } else {
        setArticles(initialMagazineArticles);
      }
    } catch (err) {
      console.warn('Could not fetch approved articles, using initial magazine articles', err);
      setArticles(initialMagazineArticles);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load the current user's own pending/rejected articles
  const loadMyArticles = useCallback(async () => {
    if (!user?.id) {
      setMyArticles([]);
      return;
    }
    setLoadingMy(true);
    try {
      const { data, error } = await supabase
        .from('magazine_articles')
        .select('*')
        .eq('user_id', user.id)
        .in('status', ['pending_review', 'rejected'])
        .order('created_at', { ascending: false });
      if (!error && data) setMyArticles(data as MagazineArticle[]);
    } catch (err) {
      console.warn('Could not load my pending articles', err);
    } finally {
      setLoadingMy(false);
    }
  }, [user?.id]);

  // Load all pending/rejected articles for admin moderation
  const loadPendingReview = useCallback(async () => {
    if (!isAdmin) {
      setPendingReview([]);
      return;
    }
    setLoadingReview(true);
    try {
      const { data, error } = await supabase
        .from('magazine_articles')
        .select('*')
        .in('status', ['pending_review', 'rejected'])
        .order('created_at', { ascending: false });
      if (!error && data) setPendingReview(data as MagazineArticle[]);
    } catch (err) {
      console.warn('Could not load pending review articles', err);
    } finally {
      setLoadingReview(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  // Detect admin status once the user is known
  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await supabase.rpc('is_full_admin');
        if (!cancelled) setIsAdmin(Boolean(data));
      } catch {
        if (!cancelled) setIsAdmin(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    void loadMyArticles();
  }, [loadMyArticles]);

  useEffect(() => {
    void loadPendingReview();
  }, [loadPendingReview]);

  // Handle Like
  const handleLike = (articleId: string) => {
    setLikedArticles((prev) => {
      const next = new Set(prev);
      const isAlreadyLiked = next.has(articleId);
      if (isAlreadyLiked) next.delete(articleId);
      else next.add(articleId);

      try {
        localStorage.setItem('bluecard_magazine_likes', JSON.stringify([...next]));
      } catch {
        // ignore storage errors
      }

      setArticles((currentArticles) =>
        currentArticles.map((a) => {
          if (a.id === articleId) {
            const currentLikes = a.likes_count ?? 0;
            return {
              ...a,
              likes_count: isAlreadyLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1,
            };
          }
          return a;
        }),
      );

      return next;
    });
  };

  // New/edited article returned by the modal
  const handleArticlePublished = (article: MagazineArticle) => {
    if (article.status === 'approved') {
      setArticles((prev) => [article, ...prev.filter((a) => a.id !== article.id)]);
    }
    void loadMyArticles();
    setEditingArticle(null);
  };

  const openNewArticleModal = () => {
    setEditingArticle(null);
    setPublishModalOpen(true);
  };

  const openEditArticleModal = (article: MagazineArticle) => {
    setEditingArticle(article);
    setPublishModalOpen(true);
  };

  const openArticle = (article: MagazineArticle) => {
    window.history.pushState({}, '', `/revista/${article.slug}`);
    setActiveArticle(article);
  };

  const handleDeleteArticle = async (article: MagazineArticle, isMine: boolean) => {
    if (!confirm('Sigur ștergi acest articol? Acțiunea nu poate fi anulată.')) return;
    setActingId(article.id);
    try {
      const { error } = await supabase.from('magazine_articles').delete().eq('id', article.id);
      if (error) throw error;
      if (isMine) {
        setMyArticles((prev) => prev.filter((a) => a.id !== article.id));
      } else {
        setPendingReview((prev) => prev.filter((a) => a.id !== article.id));
      }
      setArticles((prev) => prev.filter((a) => a.id !== article.id));
    } catch (err) {
      console.error('Delete failed', err);
      alert('Ștergerea a eșuat. Încearcă din nou.');
    } finally {
      setActingId(null);
    }
  };

  const handleReviewArticle = async (article: MagazineArticle, action: 'approve' | 'reject') => {
    const notes = reviewNotesDraft[article.id]?.trim() ?? '';
    if (action === 'reject' && !notes) {
      alert('Adaugă un mesaj cu sugestii de modificare înainte de a returna articolul.');
      return;
    }
    setActingId(article.id);
    try {
      const { error } = await supabase.rpc('review_magazine_article', {
        p_article_id: article.id,
        p_action: action,
        p_notes: notes || null,
      });
      if (error) throw error;
      setReviewNotesDraft((prev) => {
        const next = { ...prev };
        delete next[article.id];
        return next;
      });
      await loadPendingReview();
      await loadMyArticles();
      // If approved, also refresh the public feed so it appears.
      if (action === 'approve') await loadArticles();
    } catch (err) {
      console.error('Review failed', err);
      alert('Acțiunea de moderare a eșuat. Încearcă din nou.');
    } finally {
      setActingId(null);
    }
  };

  // Filtered public articles
  const filteredArticles = useMemo(() => {
    return articles.filter((article) => {
      if (selectedCategory !== 'all' && article.category !== selectedCategory) {
        return false;
      }
      if (selectedCounty && article.county !== selectedCounty) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = article.title.toLowerCase().includes(q);
        const matchesLead = article.lead.toLowerCase().includes(q);
        const matchesContent = article.content.toLowerCase().includes(q);
        const matchesAuthor = article.author_name.toLowerCase().includes(q);
        const matchesLocation = article.site_location?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesLead && !matchesContent && !matchesAuthor && !matchesLocation) {
          return false;
        }
      }
      return true;
    });
  }, [articles, selectedCategory, selectedCounty, searchQuery]);

  const featuredArticle = useMemo(() => {
    if (selectedCategory === 'all' && !searchQuery && !selectedCounty) {
      return articles[0] ?? null;
    }
    return null;
  }, [articles, selectedCategory, searchQuery, selectedCounty]);

  const listArticles = useMemo(() => {
    if (featuredArticle) {
      return filteredArticles.filter((a) => a.id !== featuredArticle.id);
    }
    return filteredArticles;
  }, [filteredArticles, featuredArticle]);

  const reportageCount = useMemo(() => articles.filter((a) => a.category === 'reportage').length, [articles]);
  const newsCount = useMemo(() => articles.filter((a) => a.category === 'news').length, [articles]);
  const advertorialCount = useMemo(
    () => articles.filter((a) => a.category === 'advertorial' || a.is_sponsored).length,
    [articles],
  );

  return (
    <>
      <Helmet>
        <title>
          {activeArticle
            ? `${activeArticle.title} | Revista Blue Card`
            : 'Revista Construcțiilor & Șantiere în Direct | Blue Card'}
        </title>
        <meta
          name="description"
          content={
            activeArticle
              ? activeArticle.lead
              : 'Jurnalul Șantierelor · Ediție Deschisă. Citește cele mai noi știri, articole și noutăți din construcții.'
          }
        />
        <meta
          property="og:title"
          content={
            activeArticle
              ? `${activeArticle.title} | Revista Blue Card`
              : 'Revista Construcțiilor & Șantiere în Direct | Blue Card'
          }
        />
        <meta
          property="og:description"
          content={
            activeArticle
              ? activeArticle.lead
              : 'Jurnalul Șantierelor · Ediție Deschisă. Citește cele mai noi știri, articole și noutăți din construcții.'
          }
        />
        <meta
          property="og:image"
          content={activeArticle?.image_url || 'https://bluecard.ro'}
        />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:image"
          content={activeArticle?.image_url || 'https://bluecard.ro'}
        />
      </Helmet>

      <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-brand-950 to-slate-900 px-5 py-16 text-white sm:px-8 sm:py-24">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-brand-600/20 via-transparent to-transparent pointer-events-none" />

          <div className="relative mx-auto max-w-6xl">
            <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-gold-300">
                  <Radio className="h-3.5 w-3.5 animate-pulse text-red-400" />
                  Jurnalul Șantierelor · Ediție Deschisă
                </div>

                <h1 className="text-3xl font-black leading-tight sm:text-5xl lg:text-6xl">
                  Revista Construcțiilor & Șantiere în Direct
                </h1>

                <p className="text-sm font-medium leading-relaxed text-slate-300 sm:text-base lg:text-lg">
                  Reportaje live de pe marile și micile șantiere din România, actualizări legislative, tehnologii de
                  execuție, interviuri cu meseriași și advertoriale dedicate industriei.
                </p>
              </div>

              {/* Action Button: "SUNT REPORTER" */}
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col shrink-0">
                <button
                  type="button"
                  onClick={openNewArticleModal}
                  className="group inline-flex items-center justify-center gap-3 rounded-full bg-amber-500 px-7 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-xl shadow-amber-500/20 transition hover:-translate-y-0.5 hover:bg-amber-400 sm:text-base"
                >
                  <PlusCircle className="h-5 w-5 transition-transform group-hover:rotate-90" />
                  Sunt reporter — Publică acum
                </button>

                <p className="text-center text-xs text-slate-400 lg:text-left">
                  Orice utilizator cu cont sau afiliat poate deveni reporter. Materialele sunt aprobate de un administrator înainte de a fi publice.
                </p>
              </div>
            </div>

            {/* Quick KPI stats strip */}
            <div className="mt-12 grid grid-cols-2 gap-3 border-t border-slate-800 pt-8 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-white/5 p-4 backdrop-blur-sm">
                <span className="text-xs font-semibold text-slate-400">Total Articole</span>
                <p className="mt-1 text-2xl font-bold text-white">{articles.length}</p>
                <p className="text-[11px] text-slate-400">Conținut actualizat</p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-white/5 p-4 backdrop-blur-sm">
                <span className="text-xs font-semibold text-amber-400">Reportaje Șantier</span>
                <p className="mt-1 text-2xl font-bold text-amber-300">{reportageCount}</p>
                <p className="text-[11px] text-slate-400">Direct de la fața locului</p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-white/5 p-4 backdrop-blur-sm">
                <span className="text-xs font-semibold text-blue-400">Știri & Normative</span>
                <p className="mt-1 text-2xl font-bold text-blue-300">{newsCount}</p>
                <p className="text-[11px] text-slate-400">Siguranță & Tehnologie</p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-white/5 p-4 backdrop-blur-sm">
                <span className="text-xs font-semibold text-purple-400">Advertoriale & Reclame</span>
                <p className="mt-1 text-2xl font-bold text-purple-300">{advertorialCount}</p>
                <p className="text-[11px] text-slate-400">Produse & Furnizori</p>
              </div>
            </div>
          </div>
        </section>

        {/* Filters and Search Bar Section */}
        <section className="sticky top-16 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md py-4">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            {/* Category tabs */}
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                  selectedCategory === 'all'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Toate ({articles.length})
              </button>

              <button
                type="button"
                onClick={() => setSelectedCategory('reportage')}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                  selectedCategory === 'reportage'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                }`}
              >
                <HardHat className="h-3.5 w-3.5" />
                Reportaje ({reportageCount})
              </button>

              <button
                type="button"
                onClick={() => setSelectedCategory('news')}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                  selectedCategory === 'news'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100'
                }`}
              >
                <Newspaper className="h-3.5 w-3.5" />
                Știri ({newsCount})
              </button>

              <button
                type="button"
                onClick={() => setSelectedCategory('advertorial')}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                  selectedCategory === 'advertorial'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'border border-purple-200 bg-purple-50 text-purple-900 hover:bg-purple-100'
                }`}
              >
                <Megaphone className="h-3.5 w-3.5" />
                Advertoriale ({advertorialCount})
              </button>

              <button
                type="button"
                onClick={() => setSelectedCategory('tech')}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                  selectedCategory === 'tech'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'border border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
                Tehnologii
              </button>
            </div>

            {/* Search and County selectors */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Caută în revistă..."
                  className="w-full rounded-full border border-slate-300 py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
                />
              </div>

              <select
                value={selectedCounty}
                onChange={(e) => setSelectedCounty(e.target.value)}
                className="rounded-full border border-slate-300 bg-white py-1.5 px-3 text-xs text-slate-800 focus:border-brand-700 focus:outline-none"
              >
                <option value="">Județ (Toate)</option>
                {counties.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
          {/* My pending / rejected articles */}
          {user && (loadingMy || myArticles.length > 0) && (
            <div className="mb-10 rounded-3xl border border-amber-200 bg-amber-50/60 p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Clock className="h-5 w-5 text-amber-600" />
                Articolele mele în așteptare
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Materialele tale necompletate sau returnate cu sugestii. Sunt vizibile doar pentru tine până la aprobare.
              </p>

              {loadingMy && (
                <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Se încarcă…
                </div>
              )}

              <div className="mt-4 space-y-3">
                {myArticles.map((article) => {
                  const st = statusLabels[article.status ?? 'pending_review'];
                  return (
                    <div
                      key={article.id}
                      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.badgeColor}`}>
                            {st.label}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            {categoryLabels[article.category].label}
                          </span>
                        </div>
                        <p className="mt-1.5 truncate font-semibold text-slate-900">{article.title}</p>
                        {article.status === 'rejected' && article.review_notes && (
                          <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-red-50 p-2 text-xs text-red-800">
                            <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>
                              <strong>Mesaj administrator:</strong> {article.review_notes}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {article.status === 'rejected' && (
                          <button
                            type="button"
                            onClick={() => openEditArticleModal(article)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Editează & retrimite
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteArticle(article, true)}
                          disabled={actingId === article.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-red-300 hover:text-red-600 disabled:opacity-60"
                        >
                          {actingId === article.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                          Șterge
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Admin moderation panel */}
          {isAdmin && (
            <div className="mb-10 rounded-3xl border border-brand-200 bg-brand-50/50 p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-brand-700" />
                Moderare Revistă & Advertoriale
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Aprobă, returnează cu sugestii sau șterge materialele trimise de reporteri.
              </p>

              {loadingReview && (
                <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Se încarcă materialele spre moderare…
                </div>
              )}

              {!loadingReview && pendingReview.length === 0 && (
                <div className="mt-4 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  Nu sunt materiale în așteptarea aprobării.
                </div>
              )}

              <div className="mt-4 space-y-4">
                {pendingReview.map((article) => {
                  const st = statusLabels[article.status ?? 'pending_review'];
                  return (
                    <div key={article.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.badgeColor}`}>
                              {st.label}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {categoryLabels[article.category].label}
                            </span>
                          </div>
                          <p className="mt-1.5 font-semibold text-slate-900">{article.title}</p>
                          <p className="text-xs text-slate-500">
                            de {article.author_name}
                            {article.author_role ? ` · ${article.author_role}` : ''}
                            {article.county ? ` · ${article.county}` : ''}
                          </p>
                        </div>
                      </div>

                      <p className="mt-2 line-clamp-2 text-xs text-slate-600">{article.lead}</p>

                      <label className="mt-3 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Mesaj / sugestii de modificare (obligatoriu la returnare)
                      </label>
                      <textarea
                        rows={2}
                        value={reviewNotesDraft[article.id] ?? ''}
                        onChange={(e) =>
                          setReviewNotesDraft((prev) => ({ ...prev, [article.id]: e.target.value }))
                        }
                        placeholder="ex: Adaugă prețul și datele de contact; scurtează paragraful 2…"
                        className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
                      />

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleReviewArticle(article, 'approve')}
                          disabled={actingId === article.id}
                          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {actingId === article.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                          Aprobă & publică
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleReviewArticle(article, 'reject')}
                          disabled={actingId === article.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Returnează cu sugestii
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteArticle(article, false)}
                          disabled={actingId === article.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-60"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Șterge
                        </button>
                      </div>

                      {article.status === 'rejected' && article.review_notes && (
                        <div className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
                          <FileWarning className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>Returnat anterior: {article.review_notes}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Featured Breaking Reportage Card */}
          {featuredArticle && (
            <div className="mb-12 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg transition duration-300 hover:shadow-2xl">
              <div className="grid lg:grid-cols-12">
                <div className="relative h-64 sm:h-80 lg:col-span-7 lg:h-full overflow-hidden bg-slate-900">
                  <img
                    src={featuredArticle.image_url}
                    alt={featuredArticle.title}
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent lg:hidden" />
                  <div className="absolute top-4 left-4 flex gap-2">
                    <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-black uppercase tracking-wider text-slate-950 shadow-md">
                      Reportajul Zilei
                    </span>
                    {featuredArticle.is_sponsored && (
                      <span className="rounded-full bg-purple-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-md">
                        Advertorial
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-5">
                  <div className="space-y-3">
                    {featuredArticle.site_location && (
                      <div className="flex items-center gap-1.5 text-xs font-bold text-brand-700">
                        <Building2 className="h-4 w-4" />
                        <span>{featuredArticle.site_location}</span>
                        {featuredArticle.county && <span>· {featuredArticle.county}</span>}
                      </div>
                    )}

                    <h2
                      onClick={() => openArticle(featuredArticle)}
                      className="cursor-pointer text-2xl font-black leading-tight text-slate-900 transition hover:text-brand-700 sm:text-3xl"
                    >
                      {featuredArticle.title}
                    </h2>

                    <p className="text-sm leading-relaxed text-slate-600 line-clamp-4">
                      {featuredArticle.lead}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{featuredArticle.author_name}</p>
                        <p className="text-[11px] text-slate-500">{featuredArticle.author_role}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openArticle(featuredArticle)}
                        className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-brand-800"
                      >
                        Citește reportajul complet &rarr;
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Advertorial Banner Spotlight */}
          <div className="mb-10 rounded-3xl border border-purple-200 bg-gradient-to-r from-purple-50 via-indigo-50 to-brand-50 p-6 sm:p-8">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-2xl space-y-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-purple-900">
                  <Megaphone className="h-3.5 w-3.5 text-purple-700" />
                  Zona Advertoriale & Parteneriate Comerciale
                </span>
                <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  Ai utilaje, materiale de construcții sau servicii tehnice de promovat?
                </h3>
                <p className="text-xs text-slate-600 sm:text-sm">
                  Publică un advertorial în revistă pentru a ajunge direct la miile de meșteri, ingineri și directori de
                  șantier din comunitatea Blue Card. Materialul este aprobat înainte de publicare.
                </p>
              </div>

              <button
                type="button"
                onClick={openNewArticleModal}
                className="shrink-0 rounded-full bg-purple-700 px-6 py-3 text-xs font-bold text-white shadow-md transition hover:bg-purple-800"
              >
                Publică un advertorial / reclamă
              </button>
            </div>
          </div>

          {/* Section Header */}
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {selectedCategory === 'reportage'
                ? 'Toate Reportajele de Șantier'
                : selectedCategory === 'news'
                ? 'Știri și Noutăți din Construcții'
                : selectedCategory === 'advertorial'
                ? 'Advertoriale & Oferte Comerciale'
                : selectedCategory === 'tech'
                ? 'Tehnologii & Materiale'
                : 'Articole & Știri Recente'}
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {filteredArticles.length} {filteredArticles.length === 1 ? 'articol' : 'articole'}
            </span>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="flex items-center justify-center gap-3 py-20 text-slate-600">
              <Loader2 className="h-6 w-6 animate-spin text-brand-700" />
              <span>Se încarcă articolele revistei...</span>
            </div>
          )}

          {/* Empty state */}
          {!loading && filteredArticles.length === 0 && (
            <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-base font-bold text-slate-900">Nu am găsit niciun articol pentru filtrele alese.</p>
              <p className="mt-2 text-xs text-slate-500">Încearcă să resetezi căutarea sau fii primul care publică un reportaj!</p>
              <button
                type="button"
                onClick={openNewArticleModal}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-500 px-6 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <PlusCircle className="h-4 w-4" />
                Sunt reporter — Publică primul articol
              </button>
            </div>
          )}

          {/* Articles Grid */}
          {!loading && listArticles.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {listArticles.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  onReadMore={openArticle}
                  onLike={handleLike}
                  isLiked={likedArticles.has(article.id)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Article Detail Reading Modal */}
      {activeArticle && (
        <ArticleDetailModal
          article={activeArticle}
          onClose={() => {
            window.history.pushState({}, '', '/revista');
            setActiveArticle(null);
          }}
          onLike={handleLike}
          isLiked={likedArticles.has(activeArticle.id)}
        />
      )}

      {/* Reporter Publishing Modal (new or edit) */}
      {publishModalOpen && (
        <ReporterPublishModal
          onClose={() => {
            setPublishModalOpen(false);
            setEditingArticle(null);
          }}
          onArticlePublished={handleArticlePublished}
          editArticle={editingArticle}
        />
      )}
      </div>
    </>
  );
}
