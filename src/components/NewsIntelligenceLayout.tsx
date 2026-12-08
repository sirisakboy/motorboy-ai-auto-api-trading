import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, RefreshCw, Search, ShieldCheck, Clock3, RadioTower } from 'lucide-react';
import type { NewsArticle, NewsCategory, RssFeedRecord } from '../types';
import { NEWS_CATEGORY_OPTIONS, canonicalNewsCategory, newsCategoryLabel } from '../services/newsTaxonomy';

type NewsPayload = {
  articles?: NewsArticle[];
  sources?: RssFeedRecord[];
  fetchedAt?: string;
  cached?: boolean;
};

type CategoryFilter = 'ALL' | NewsCategory;

export const NewsIntelligenceLayout: React.FC = () => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [sources, setSources] = useState<RssFeedRecord[]>([]);
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [query, setQuery] = useState('');
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadNews = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const response = await fetch(forceRefresh ? '/api/news-intelligence?refresh=1' : '/api/news-intelligence', {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(18000),
      });
      if (!response.ok) throw new Error(`RSS service returned HTTP ${response.status}`);
      const payload = (await response.json()) as NewsPayload;
      setArticles(Array.isArray(payload.articles) ? payload.articles : []);
      setSources(Array.isArray(payload.sources) ? payload.sources : []);
      setFetchedAt(payload.fetchedAt || new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข่าวจาก RSS ได้');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadNews();
  }, [loadNews]);

  const visibleArticles = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return articles
      .filter((article) => category === 'ALL' || canonicalNewsCategory(article.category) === category)
      .filter((article) => {
        if (!needle) return true;
        return [article.title, article.summary, article.source]
          .some((value) => (value || '').toLocaleLowerCase().includes(needle));
      })
      .sort((a, b) => {
        const aTime = Date.parse(a.publishedAt || a.fetchedAt || '') || 0;
        const bTime = Date.parse(b.publishedAt || b.fetchedAt || '') || 0;
        return bTime - aTime;
      });
  }, [articles, category, query]);

  const staleCount = articles.filter((article) => article.stale).length;
  const healthySources = sources.filter((source) => source.lastStatus === 200).length;
  const categoryCount = new Set(
    articles.map((article) => canonicalNewsCategory(article.category)).filter(Boolean)
  ).size;

  const formatDate = (value?: string) => {
    if (!value || !Number.isFinite(Date.parse(value))) return 'เวลาเผยแพร่ไม่ระบุ';
    return new Date(value).toLocaleString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Bangkok',
    });
  };

  return (
    <section
      aria-label="News Intelligence"
      data-testid="news-intelligence-layout"
      className="w-full min-w-0 space-y-4 overflow-hidden rounded-2xl border border-white/10 bg-[#0b1120] p-3 text-[#e5e7eb] sm:p-4"
    >
      <header className="flex min-w-0 flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-300/80">
            MotorBoy Intelligence
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-100 sm:text-xl">
            News Intelligence Center
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">
            ศูนย์รวมข่าวหลายภูมิภาค แยกหมวด ตรวจสอบเวลาเผยแพร่ และติดตามสถานะแหล่งข้อมูล
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadNews(true)}
          disabled={refreshing}
          className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-cyan-300/20 bg-cyan-300/5 px-3 py-2 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-300/10 disabled:cursor-wait disabled:opacity-50 sm:w-auto"
        >
          <RefreshCw aria-hidden="true" className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'กำลังอัปเดต' : 'รีเฟรชข่าว'}
        </button>
      </header>

      <div className="grid min-w-0 grid-cols-2 gap-2 xl:grid-cols-4">
        {[
          { label: 'ข่าวที่โหลดได้', value: articles.length, icon: RadioTower },
          { label: 'แหล่งข่าวตอบกลับ', value: `${healthySources}/${sources.length}`, icon: ShieldCheck },
          { label: 'หมวดที่มีข้อมูล', value: categoryCount, icon: Search },
          { label: 'ข่าวเกิน 36 ชั่วโมง', value: staleCount, icon: Clock3 },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="min-w-0 rounded-xl border border-white/10 bg-[#111a2b] p-2.5 sm:p-3">
            <div className="flex min-w-0 items-center gap-2 text-slate-400">
              <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate text-[10px] sm:text-[11px]">{label}</span>
            </div>
            <p className="mt-2 text-lg font-semibold tabular-nums text-slate-100 sm:text-xl">{value}</p>
          </div>
        ))}
      </div>

      <div className="min-w-0 space-y-3">
        <label className="relative block min-w-0">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ค้นหาหัวข้อข่าว แหล่งข่าว หรือเนื้อหา"
            aria-label="ค้นหาข่าว"
            className="h-10 w-full min-w-0 rounded-lg border border-white/10 bg-[#111a2b] pl-9 pr-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-cyan-300/40"
          />
        </label>
        <div className="scrollbar-none flex min-w-0 gap-1.5 overflow-x-auto pb-1" aria-label="News categories">
          <button
            type="button"
            onClick={() => setCategory('ALL')}
            aria-pressed={category === 'ALL'}
            className={`min-h-9 shrink-0 rounded-lg px-3 py-2 text-[11px] font-medium transition-colors ${category === 'ALL' ? 'bg-slate-700 text-white' : 'bg-white/[0.04] text-slate-400 hover:text-white'}`}
          >
            ทั้งหมด
          </button>
          {NEWS_CATEGORY_OPTIONS.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setCategory(item.id)}
              aria-pressed={category === item.id}
              className={`min-h-9 shrink-0 rounded-lg px-3 py-2 text-[11px] font-medium transition-colors ${category === item.id ? 'bg-cyan-300/10 text-cyan-200 ring-1 ring-cyan-300/20' : 'bg-white/[0.04] text-slate-400 hover:text-white'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-amber-300/20 bg-amber-300/[0.05] px-3 py-2 text-xs text-amber-200">
          โหลดข่าวไม่สำเร็จ: {error}
        </div>
      )}

      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,18rem)]">
        <div className="min-w-0 space-y-3">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-100">
              ข่าวล่าสุด <span className="ml-1 text-xs font-normal text-slate-500">({visibleArticles.length})</span>
            </h3>
            <span className="text-[10px] text-slate-500">
              {fetchedAt ? `ซิงค์ ${formatDate(fetchedAt)}` : 'ยังไม่มีเวลาซิงค์'}
            </span>
          </div>

          {loading ? (
            <div aria-live="polite" className="rounded-xl border border-white/10 bg-[#111a2b] p-6 text-center text-xs text-slate-400">
              กำลังโหลดข่าวจากแหล่งข้อมูล...
            </div>
          ) : visibleArticles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-500">
              ไม่พบข่าวในหมวดหรือคำค้นหานี้
            </div>
          ) : (
            visibleArticles.map((article) => (
              <article key={article.id} className="min-w-0 rounded-xl border border-white/10 bg-[#111a2b] p-3 transition-colors hover:border-white/15 sm:p-4">
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[10px]">
                  <span className="font-semibold text-cyan-200">{newsCategoryLabel(article.category)}</span>
                  <span className="max-w-[10rem] truncate text-slate-500">{article.source}</span>
                  {article.stale ? (
                    <span className="rounded-md border border-amber-300/20 bg-amber-300/5 px-1.5 py-0.5 text-amber-200">ข่าวเก่า</span>
                  ) : article.publishedAt && Number.isFinite(Date.parse(article.publishedAt)) ? (
                    <span className="rounded-md border border-emerald-300/20 bg-emerald-300/5 px-1.5 py-0.5 text-emerald-200">มีเวลาเผยแพร่</span>
                  ) : (
                    <span className="rounded-md border border-white/10 px-1.5 py-0.5 text-slate-500">ไม่ระบุเวลา</span>
                  )}
                </div>
                <h4 className="mt-2 break-words text-sm font-semibold leading-6 text-slate-100">{article.title}</h4>
                {article.summary && (
                  <p className="mt-1 line-clamp-3 break-words text-xs leading-5 text-slate-400">{article.summary}</p>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2">
                  <time className="text-[10px] text-slate-500" dateTime={article.publishedAt || undefined}>
                    {formatDate(article.publishedAt)}
                  </time>
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-cyan-300 transition-colors hover:bg-cyan-300/10 hover:text-cyan-100 focus-visible:outline-offset-2"
                  >
                    อ่านจากต้นทาง <ExternalLink aria-hidden="true" className="h-3 w-3" />
                  </a>
                </div>
              </article>
            ))
          )}
        </div>

        <aside className="min-w-0 space-y-3">
          <section className="rounded-xl border border-white/10 bg-[#111a2b] p-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-100">สถานะแหล่งข่าว</h3>
              <span className="text-[10px] tabular-nums text-slate-500">{healthySources}/{sources.length} ปกติ</span>
            </div>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto overscroll-contain pr-1">
              {sources.length === 0 ? (
                <p className="text-[11px] text-slate-500">ยังไม่มีข้อมูลสถานะแหล่งข่าว</p>
              ) : sources.map((source) => (
                <div key={source.url} className="flex min-w-0 items-start justify-between gap-2 border-b border-white/5 pb-2 last:border-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] text-slate-300">{source.name}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{source.lastFetchedAt ? `ตรวจล่าสุด ${formatDate(source.lastFetchedAt)}` : 'ยังไม่เคยตรวจ'}</p>
                  </div>
                  <span className={`shrink-0 text-[10px] tabular-nums ${source.lastStatus === 200 ? 'text-emerald-300' : source.lastStatus ? 'text-amber-300' : 'text-slate-500'}`}>
                    {source.lastStatus ? `HTTP ${source.lastStatus}` : 'รอสถานะ'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-cyan-300/15 bg-cyan-300/[0.03] p-3">
            <h3 className="text-xs font-semibold text-slate-100">หลักเกณฑ์คุณภาพข่าว</h3>
            <ul className="mt-2 space-y-2 text-[11px] leading-5 text-slate-400">
              <li>• มีลิงก์กลับไปยังต้นฉบับทุกข่าว</li>
              <li>• แยกเวลาเผยแพร่จากเวลาดึงข้อมูล</li>
              <li>• แจ้งข่าวที่เก่ากว่า 36 ชั่วโมง</li>
              <li>• แยกสถานะ Feed ที่ตอบกลับและไม่ตอบกลับ</li>
              <li>• หมวดข่าวเป็นการจัดกลุ่มเบื้องต้น ไม่ใช่ข้อสรุปจาก AI</li>
            </ul>
          </section>
        </aside>
      </div>
    </section>
  );
};
