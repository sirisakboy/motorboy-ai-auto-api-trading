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
      className="w-full rounded-2xl border border-white/10 bg-[#0c0c14] p-3 text-[#e5e7eb] sm:p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c77dff]">
            MotorBoy Intelligence
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-100">
            News Intelligence Center
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            ศูนย์รวมข่าวจากแหล่งข้อมูลหลายภูมิภาค แยกหมวดและตรวจสอบความสดของข้อมูล
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadNews(true)}
          disabled={refreshing}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#9d4edd]/30 bg-[#9d4edd]/10 px-3 py-2 text-xs font-medium text-[#c77dff] transition-colors hover:bg-[#9d4edd]/20 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'กำลังอัปเดต' : 'รีเฟรชข่าว'}
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-4">
        {[
          { label: 'ข่าวที่โหลดได้', value: articles.length, icon: RadioTower },
          { label: 'แหล่งข่าวตอบกลับ', value: `${healthySources}/${sources.length}`, icon: ShieldCheck },
          { label: 'หมวดที่มีข้อมูล', value: categoryCount, icon: Search },
          { label: 'ข่าวเกิน 36 ชั่วโมง', value: staleCount, icon: Clock3 },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="min-w-0 rounded-xl border border-white/10 bg-[#141426] p-3">
            <div className="flex items-center gap-2 text-slate-400">
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="text-[11px]">{label}</span>
            </div>
            <p className="mt-2 text-xl font-semibold tabular-nums text-slate-100">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ค้นหาหัวข้อข่าว แหล่งข่าว หรือเนื้อหา"
            className="h-10 w-full rounded-lg border border-white/10 bg-[#141426] pl-9 pr-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-[#9d4edd]/50"
          />
        </label>
        <div className="flex flex-wrap gap-1.5" aria-label="News categories">
          <button
            type="button"
            onClick={() => setCategory('ALL')}
            aria-pressed={category === 'ALL'}
            className={`rounded-lg px-3 py-2 text-[11px] font-medium transition-colors ${
              category === 'ALL' ? 'bg-slate-700 text-white' : 'bg-white/[0.04] text-slate-400 hover:text-white'
            }`}
          >
            ทั้งหมด
          </button>
          {NEWS_CATEGORY_OPTIONS.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setCategory(item.id)}
              aria-pressed={category === item.id}
              className={`rounded-lg px-3 py-2 text-[11px] font-medium transition-colors ${
                category === item.id ? 'bg-[#9d4edd]/15 text-[#c77dff] ring-1 ring-[#9d4edd]/30' : 'bg-white/[0.04] text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="mt-3 rounded-lg border border-amber-300/20 bg-amber-300/[0.05] px-3 py-2 text-xs text-amber-200">
          โหลดข่าวไม่สำเร็จ: {error}
        </div>
      )}

      <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-100">
              ข่าวล่าสุด <span className="ml-1 text-xs font-normal text-slate-500">({visibleArticles.length})</span>
            </h3>
            <span className="text-[10px] text-slate-500">
              {fetchedAt ? `ดึงข้อมูล ${formatDate(fetchedAt)}` : 'ยังไม่มีเวลาซิงค์'}
            </span>
          </div>

          {loading ? (
            <div className="rounded-xl border border-white/10 bg-[#141426] p-6 text-center text-xs text-slate-400">
              กำลังโหลดข่าวจากแหล่งข้อมูล...
            </div>
          ) : visibleArticles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-500">
              ไม่พบข่าวในหมวดหรือคำค้นหานี้
            </div>
          ) : (
            visibleArticles.map((article) => (
              <article key={article.id} className="rounded-xl border border-white/10 bg-[#141426] p-3">
                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  <span className="font-semibold text-cyan-200">{newsCategoryLabel(article.category)}</span>
                  <span className="text-slate-500">{article.source}</span>
                  {article.stale ? (
                    <span className="rounded-md border border-amber-300/20 bg-amber-300/5 px-1.5 py-0.5 text-amber-200">ข่าวเก่า</span>
                  ) : article.publishedAt && Number.isFinite(Date.parse(article.publishedAt)) ? (
                    <span className="rounded-md border border-emerald-300/20 bg-emerald-300/5 px-1.5 py-0.5 text-emerald-200">อยู่ในช่วงสด</span>
                  ) : (
                    <span className="rounded-md border border-white/10 px-1.5 py-0.5 text-slate-500">ไม่ระบุเวลา</span>
                  )}
                  <span className="ml-auto text-slate-500">{formatDate(article.publishedAt)}</span>
                </div>
                <h4 className="mt-2 text-sm font-semibold leading-6 text-slate-100">{article.title}</h4>
                {article.summary && (
                  <p className="mt-1 text-xs leading-5 text-slate-400">{article.summary}</p>
                )}
                <div className="mt-2 flex justify-end">
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-300 hover:text-cyan-100"
                  >
                    อ่านจากต้นทาง <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </article>
            ))
          )}
        </div>

        <aside className="min-w-0 space-y-3">
          <section className="rounded-xl border border-white/10 bg-[#141426] p-3">
            <h3 className="text-xs font-semibold text-slate-100">สถานะแหล่งข่าว</h3>
            <div className="mt-3 space-y-2">
              {sources.length === 0 ? (
                <p className="text-[11px] text-slate-500">ยังไม่มีข้อมูลสถานะแหล่งข่าว</p>
              ) : sources.map((source) => (
                <div key={source.url} className="flex items-start justify-between gap-2 border-b border-white/5 pb-2 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] text-slate-300">{source.name}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{source.lastFetchedAt ? `ตรวจล่าสุด ${formatDate(source.lastFetchedAt)}` : 'ยังไม่เคยตรวจ'}</p>
                  </div>
                  <span className={`shrink-0 text-[10px] ${source.lastStatus === 200 ? 'text-emerald-300' : source.lastStatus ? 'text-amber-300' : 'text-slate-500'}`}>
                    {source.lastStatus ? `HTTP ${source.lastStatus}` : 'รอสถานะ'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-cyan-300/15 bg-cyan-300/[0.03] p-3">
            <h3 className="text-xs font-semibold text-slate-100">หลักเกณฑ์คุณภาพข่าว</h3>
            <ul className="mt-2 space-y-2 text-[11px] leading-5 text-slate-400">
              <li>• แสดงลิงก์กลับไปยังต้นฉบับทุกข่าว</li>
              <li>• แยกเวลาเผยแพร่จากเวลาดึงข้อมูล</li>
              <li>• แจ้งเตือนข่าวที่เก่ากว่า 36 ชั่วโมง</li>
              <li>• แยกสถานะ Feed ที่ตอบกลับและไม่ตอบกลับ</li>
              <li>• หมวดข่าวเป็นการจัดกลุ่มเบื้องต้น ไม่ใช่ข้อสรุปจาก AI</li>
            </ul>
          </section>
        </aside>
      </div>
    </section>
  );
};
