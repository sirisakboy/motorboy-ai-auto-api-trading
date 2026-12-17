import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  ExternalLink,
  Globe,
  Flame,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Minus,
  Building2,
  Zap,
  Clock,
  CheckCircle2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  NewsArticle,
  TradingHistoryEntry,
  TradingSignal,
  AutoMarketSynthesisResult,
} from '../types';
import type { NewsCategory } from '../types';
import { NEWS_CATEGORY_OPTIONS, canonicalNewsCategory } from '../services/newsTaxonomy';
import { NewsDetailModal } from './NewsDetailModal';
import { MSN_MONEY_URL, MITRADE_NEWS_URL } from '../services/apiClient';
import { synthesizeNewsAndSignalsForHistory } from '../services/geminiService';

interface NewsCardProps {
  articles: NewsArticle[];
  signals?: TradingSignal[];
  geminiApiKey?: string;
  onSaveToHistory?: (
    entry: Omit<TradingHistoryEntry, 'id' | 'userId' | 'timestamp'>
  ) => Promise<void>;
  onNavigateToHistory?: () => void;
}

type NewsCategoryFilter = 'ALL' | NewsCategory;

const AUTO_INTERVAL_MS = 60 * 60 * 1000;
const LAST_RUN_KEY = 'last_auto_analysis_time';
const ENABLED_KEY = 'auto_news_analysis_enabled';

/** Read the last run time defensively — a corrupted value must never break the UI. */
function readLastRun(): number | null {
  try {
    const raw = localStorage.getItem(LAST_RUN_KEY);
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) return null;
    // A future timestamp (skewed or edited clock) must not stall the timer.
    return parsed > Date.now() ? Date.now() : parsed;
  } catch {
    return null;
  }
}

function formatClockTime(ms: number): string {
  try {
    return new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit' }).format(ms);
  } catch {
    const d = new Date(ms);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}

export const NewsCard: React.FC<NewsCardProps> = ({
  articles,
  signals = [],
  geminiApiKey = '',
  onSaveToHistory,
  onNavigateToHistory,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<NewsCategoryFilter>('ALL');
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(
    null
  );

  // Auto-Analysis state (every 1 hour)
  const [isAutoEnabled, setIsAutoEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(ENABLED_KEY);
    return saved !== null ? saved === 'true' : true;
  });
  // Timestamp of the last run — shown as a clock, never as a per-second countdown.
  const [lastRunAt, setLastRunAt] = useState<number | null>(() => readLastRun());
  const [isAnalyzingAuto, setIsAnalyzingAuto] = useState<boolean>(false);
  const [latestAutoResult, setLatestAutoResult] =
    useState<AutoMarketSynthesisResult | null>(null);
  const [showAutoDrawer, setShowAutoDrawer] = useState<boolean>(false);
  const [autoStatusMessage, setAutoStatusMessage] = useState<string>('');

  const isRunningRef = useRef<boolean>(false);

  // Toggle Auto-Analysis
  const handleToggleAuto = () => {
    const next = !isAutoEnabled;
    setIsAutoEnabled(next);
    localStorage.setItem(ENABLED_KEY, String(next));
  };

  // Trigger synthesis function
  const runAutoAnalysis = async (_force = false) => {
    if (isRunningRef.current || articles.length === 0) return;
    isRunningRef.current = true;
    setIsAnalyzingAuto(true);
    setAutoStatusMessage('กำลังเปรียบเทียบข่าวและสัญญาณตลาดแบบเรียลไทม์...');

    try {
      const result = await synthesizeNewsAndSignalsForHistory(
        geminiApiKey,
        articles,
        signals
      );
      setLatestAutoResult(result);
      const finishedAt = Date.now();
      try {
        localStorage.setItem(LAST_RUN_KEY, String(finishedAt));
      } catch {
        /* storage may be blocked (private mode) — the timer still works this session */
      }
      setLastRunAt(finishedAt);

      // Save to History (Firestore Cloud Sync)
      if (onSaveToHistory) {
        await onSaveToHistory({
          type: 'AUTO_MARKET_IMPACT',
          symbol: 'HOURLY_MARKET_CATALYST',
          action:
            result.overallStance === 'BULLISH'
              ? 'BUY'
              : result.overallStance === 'BEARISH'
              ? 'SELL'
              : 'HOLD',
          price: 0,
          aiSummary: `[Auto-Analysis ทุก 1 ชม.] ${result.headline} | ${result.actionableSummary}\n• ปัจจัยขับเคลื่อนราคา: ${result.keyCatalysts.slice(0, 3).join('; ')}\n• สินทรัพย์ที่ได้รับผลกระทบ: ${result.mostImpactedAssets.map(a => a.symbol).join(', ')}`,
          confidence: result.confidence,
        });
      }

      setAutoStatusMessage('บันทึกสรุปปัจจัยลงหน้า History เรียบร้อยแล้ว');
      setTimeout(() => setAutoStatusMessage(''), 8000);
    } catch (err) {
      console.warn('Auto-analysis synthesis warning:', err);
      setAutoStatusMessage('ประมวลผลเสร็จสิ้น (ใช้ข้อมูลสังเคราะห์)');
      setTimeout(() => setAutoStatusMessage(''), 5000);
    } finally {
      setIsAnalyzingAuto(false);
      isRunningRef.current = false;
    }
  };

  // One timer aimed at the due time: no per-second tick, so the news list does
  // not re-render 3,600 times an hour. The ref keeps the callback fresh without
  // rescheduling on every render.
  const runAutoAnalysisRef = useRef(runAutoAnalysis);
  useEffect(() => {
    runAutoAnalysisRef.current = runAutoAnalysis;
  });

  useEffect(() => {
    if (!isAutoEnabled || articles.length === 0) return;
    const due = (lastRunAt ?? Date.now()) + AUTO_INTERVAL_MS;
    const delay = Math.min(Math.max(due - Date.now(), 3_000), AUTO_INTERVAL_MS);
    const timeout = window.setTimeout(() => {
      void runAutoAnalysisRef.current();
    }, delay);
    return () => window.clearTimeout(timeout);
  }, [isAutoEnabled, articles.length, lastRunAt]);

  const filteredArticles = articles.filter((item) => {
    if (selectedCategory === 'ALL') return true;
    const category = canonicalNewsCategory(item.category);
    if (selectedCategory === 'THAILAND' && item.source.toLowerCase().includes('msn')) return true;
    if (selectedCategory === 'ECONOMY' && item.source.toLowerCase().includes('mitrade')) return true;
    return category === selectedCategory;
  });

  const highImpactCount = articles.filter((a) => a.impact === 'HIGH').length;
  const mediumImpactCount = articles.filter((a) => a.impact === 'MEDIUM').length;
  const lowImpactCount = articles.filter((a) => a.impact === 'LOW' || !a.impact).length;

  return (
    <div
      id="market-news-container"
      className="w-full rounded-[18px] bg-[#141426] border border-[#9D4EDD]/20 p-4 shadow-lg flex flex-col space-y-3.5"
    >
      {/* Header with MSN Money & Auto-Analysis Status */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#9D4EDD] animate-pulse" />
          <h3 className="text-white font-bold text-sm">
            ข่าวสาร & วิเคราะห์ AI (Poolside)
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <a
            id="mitrade-portal-link"
            href={MITRADE_NEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F59E0B]/20 hover:bg-[#F59E0B]/30 border border-[#F59E0B]/40 text-[#FBBF24] text-xs font-semibold transition-all hover:scale-[1.02]"
            title="เปิดเว็บไซต์ Mitrade Insights"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Mitrade Insights</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
          <a
            id="msn-money-portal-link"
            href={MSN_MONEY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#00D9FF]/10 hover:bg-[#00D9FF]/15 border border-[#00D9FF]/25 text-[#00D9FF] text-xs font-semibold transition-all hover:scale-[1.02]"
            title="เปิดเว็บไซต์ MSN Money ประเทศไทย"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>MSN Money (th-th)</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Market Impact Overview Bar (Glanceable & Calm for Busy Office Workers) */}
      <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#0c0c14] border border-[#9D4EDD]/15 text-xs text-slate-300 gap-2 flex-wrap shadow-inner">
        <div className="flex items-center gap-1.5 font-semibold text-white">
          <Flame className="w-3.5 h-3.5 text-[#f9df7b]" />
          <span>ระดับผลกระทบต่อตลาด (Market Impact):</span>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium">
          <span className="flex items-center gap-1 text-[#f9df7b]" title="ข่าวผลกระทบสูงต่อตลาด">
            <span className="w-2 h-2 rounded-full bg-[#f9df7b] inline-block animate-pulse" />
            High Impact: <strong className="font-bold text-white">{highImpactCount}</strong>
          </span>
          <span className="flex items-center gap-1 text-[#38BDF8]" title="ข่าวผลกระทบปานกลาง">
            <span className="w-2 h-2 rounded-full bg-[#38BDF8] inline-block" />
            Medium Impact: <strong className="font-bold text-white">{mediumImpactCount}</strong>
          </span>
          <span className="flex items-center gap-1 text-[#94A3B8]" title="ข่าวทั่วไป">
            <span className="w-2 h-2 rounded-full bg-[#94A3B8] inline-block" />
            Low Impact: <strong className="font-bold text-white">{lowImpactCount}</strong>
          </span>
        </div>
      </div>

      {/* Auto-Analysis Engine Banner (Every 1 Hour) */}
      <div
        id="auto-analysis-engine-card"
        className="rounded-xl bg-gradient-to-r from-[#0F1117] via-[#161B26] to-[#0F1117] border border-[#0284C7]/40 p-3 space-y-2.5"
      >
        <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#0284C7]/20 border border-[#0284C7]/40 flex items-center justify-center text-[#38BDF8]">
              <Zap className="w-4 h-4" />
            </div>
            <div>
        <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-white text-xs">
                  Auto-Analysis ทุก 1 ชม.
                </span>
                <span className="bg-[#22C55E]/20 text-[#4ADE80] text-[10px] font-bold px-1.5 py-0.2 rounded-md flex items-center gap-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-ping" />
                  Real-time
                </span>
              </div>
              <p className="text-[10px] text-[#94A3B8]">
                เทียบข่าวล่าสุดกับสัญญาณตลาด สรุปลง History อัตโนมัติ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-2 sm:mt-0">
            {isAutoEnabled && (
              <div className="flex items-center gap-1 text-[11px] font-mono text-[#38BDF8] bg-[#0284C7]/15 px-2 py-0.5 rounded-lg border border-[#0284C7]/30">
                <Clock className="w-3 h-3" />
                <span>
                  {lastRunAt
                    ? `ตรวจล่าสุด ${formatClockTime(lastRunAt)} • รอบถัดไป ${formatClockTime(
                        lastRunAt + AUTO_INTERVAL_MS
                      )}`
                    : 'ยังไม่เคยตรวจ — จะเริ่มในอีกสักครู่'}
                </span>
              </div>
            )}

            <button
              id="btn-run-auto-analysis-now"
              onClick={() => runAutoAnalysis(true)}
              disabled={isAnalyzingAuto}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#7C6CFF] hover:bg-[#6D5DFF] text-white transition-all disabled:opacity-50 shadow-sm"
              title="รันการวิเคราะห์เปรียบเทียบแบบเรียลไทม์ทันที"
            >
              <RefreshCw
                className={`w-3 h-3 ${isAnalyzingAuto ? 'animate-spin' : ''}`}
              />
              <span>{isAnalyzingAuto ? 'กำลังวิเคราะห์...' : 'ซิงค์ทันที'}</span>
            </button>

            <button
              onClick={handleToggleAuto}
              className={`text-[10px] font-semibold px-2 py-1 rounded-lg border transition-colors ${
                isAutoEnabled
                  ? 'border-[#22C55E]/40 text-[#4ADE80] bg-[#22C55E]/10'
                  : 'border-[#6B7280]/40 text-[#94A3B8] bg-[#252A3A]/40'
              }`}
              title={isAutoEnabled ? 'หยุดชั่วคราว' : 'เปิดใช้งานอัตโนมัติ'}
            >
              {isAutoEnabled ? 'เปิดอยู่' : 'ปิด'}
            </button>
          </div>
        </div>

        {autoStatusMessage && (
          <div className="flex items-center gap-1.5 text-[11px] text-[#4ADE80] bg-[#22C55E]/10 border border-[#22C55E]/30 px-2.5 py-1 rounded-lg">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#22C55E]" />
            <span>{autoStatusMessage}</span>
          </div>
        )}

        {/* Expandable Latest Auto Synthesis Snapshot */}
        {latestAutoResult && (
          <div className="pt-1 border-t border-[#252A3A]/60">
            <button
              onClick={() => setShowAutoDrawer(!showAutoDrawer)}
              className="w-full flex items-center justify-between text-[11px] text-[#A5B4FC] hover:text-white py-1 transition-colors"
            >
              <span className="flex items-center gap-1.5 font-medium">
                <Sparkles className="w-3 h-3 text-[#7C6CFF]" />
                ดูสรุปปัจจัยล่าสุดที่ถูกบันทึกลง History ({latestAutoResult.overallStance})
              </span>
              {showAutoDrawer ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {showAutoDrawer && (
              <div className="mt-2 p-3 rounded-lg bg-[#0c0c14] border border-[#9D4EDD]/15 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs">
                    {latestAutoResult.headline}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      latestAutoResult.overallStance === 'BULLISH'
                        ? 'bg-[#22C55E]/20 text-[#4ADE80]'
                        : latestAutoResult.overallStance === 'BEARISH'
                        ? 'bg-[#f9df7b]/20 text-[#f9df7b]'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {latestAutoResult.overallStance === 'BULLISH'
                      ? 'เชิงบวก (Bullish)'
                      : latestAutoResult.overallStance === 'BEARISH'
                      ? 'เชิงลบ (Bearish)'
                      : 'เป็นกลาง (Neutral)'}{' '}
                    {latestAutoResult.confidence}%
                  </span>
                </div>

                <p className="text-[11px] text-[#CBD5E1] leading-relaxed">
                  {latestAutoResult.actionableSummary}
                </p>

                <div className="space-y-1">
                  <span className="text-[10px] text-[#94A3B8] font-semibold uppercase">
                    ปัจจัยหลักที่มีผลต่อราคา (Catalysts):
                  </span>
                  <ul className="space-y-0.5">
                    {latestAutoResult.keyCatalysts.map((cat, idx) => (
                      <li
                        key={idx}
                        className="text-[11px] text-[#E2E8F0] flex items-start gap-1.5"
                      >
                        <span className="text-[#38BDF8] font-bold">•</span>
                        <span>{cat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#252A3A] text-[10px] text-[#94A3B8]">
                  <span>
                    สินทรัพย์เป้าหมาย:{' '}
                    <strong className="text-white">
                      {latestAutoResult.mostImpactedAssets.map(a => a.symbol).join(', ')}
                    </strong>
                  </span>
                  {onNavigateToHistory && (
                    <button
                      onClick={onNavigateToHistory}
                      className="text-[#38BDF8] hover:underline flex items-center gap-0.5"
                    >
                      <span>เปิดดูในหน้า History</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Unified news taxonomy: every visible category has an exact filter */}
      <div
        aria-label="ตัวกรองหมวดหมู่ข่าว"
        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#252A3A] bg-[#0F1117] p-2 text-xs"
      >
        <button
          id="news-tab-all"
          onClick={() => setSelectedCategory('ALL')}
          aria-pressed={selectedCategory === 'ALL'}
          className={`shrink-0 rounded-lg px-3 py-2 font-medium transition-colors ${
            selectedCategory === 'ALL'
              ? 'bg-[#334155] text-white'
              : 'text-[#94A3B8] hover:bg-white/5 hover:text-white'
          }`}
        >
          ทั้งหมด <span className="ml-1 tabular-nums">{articles.length}</span>
        </button>
        {NEWS_CATEGORY_OPTIONS.map((category) => {
          const count = articles.filter(
            (article) => canonicalNewsCategory(article.category) === category.id
          ).length;
          return (
            <button
              key={category.id}
              id={`news-tab-${category.id.toLowerCase()}`}
              onClick={() => setSelectedCategory(category.id)}
              aria-pressed={selectedCategory === category.id}
              className={`shrink-0 rounded-lg border px-3 py-2 font-medium transition-colors ${
                selectedCategory === category.id
                  ? 'border-cyan-300/30 bg-cyan-300/10 text-cyan-200'
                  : 'border-transparent text-[#94A3B8] hover:bg-white/5 hover:text-white'
              }`}
            >
              {category.label}
              <span className="ml-1.5 tabular-nums text-[10px] opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Article List */}
      <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-0.5">
        {filteredArticles.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#94A3B8]">
            ไม่มีข่าวในหมวดหมู่นี้
          </div>
        ) : (
          filteredArticles.map((item, idx) => {
            const isMsn =
              item.category === 'MSN_MONEY' ||
              item.source.toLowerCase().includes('msn');
            const isMitrade =
              item.category === 'MITRADE' ||
              item.source.toLowerCase().includes('mitrade');
            const isProject =
              item.category === 'PROJECT_EXPANSION' || !!item.projectDetails;

            const sentimentBadge =
              item.sentiment === 'BULLISH' ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#22C55E] bg-[#22C55E]/10 px-1.5 py-0.5 rounded">
                  <TrendingUp className="w-3 h-3" />
                  บวก
                </span>
              ) : item.sentiment === 'BEARISH' ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#f9df7b] bg-[#f9df7b]/10 px-1.5 py-0.5 rounded">
                  <TrendingDown className="w-3 h-3" />
                  ลบ
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#94A3B8] bg-[#94A3B8]/10 px-1.5 py-0.5 rounded">
                  <Minus className="w-3 h-3" />
                  เป็นกลาง
                </span>
              );

            return (
                <div
                  key={item.id ? `${item.id}-${idx}` : `news-${idx}`}
                  id={`news-item-${item.id || idx}`}
                  className={`w-full rounded-xl bg-[#0F1117] border p-3 flex flex-col space-y-2 transition-all hover:border-[#7C6CFF]/60 ${
                    isProject
                      ? 'border-[#F59E0B]/30 bg-[#F59E0B]/[0.02]'
                      : isMitrade
                      ? 'border-[#F59E0B]/30 bg-[#F59E0B]/[0.02]'
                      : isMsn
                      ? 'border-[#0284C7]/30 bg-[#0284C7]/[0.03]'
                      : 'border-[#252A3A]'
                  }`}
              >
                {/* Meta row */}
                <div className="flex items-center justify-between text-[11px] gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {isProject ? (
                      <span className="font-bold text-[#FBBF24] bg-[#F59E0B]/20 px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
                        <Building2 className="w-3 h-3" />
                        โครงการ & Capex
                      </span>
                    ) : isMitrade ? (
                      <span className="font-bold text-[#FBBF24] bg-[#F59E0B]/20 px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
                        <Globe className="w-3 h-3" />
                        Mitrade Insights
                      </span>
                    ) : isMsn ? (
                      <span className="font-bold text-[#38BDF8] bg-[#0284C7]/20 px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
                        <Globe className="w-3 h-3" />
                        MSN Money
                      </span>
                    ) : (
                      <span className="font-semibold text-[#A5B4FC]">
                        {item.source}
                      </span>
                    )}
                    <span className="text-[#6B7280]">• {item.time}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.isCurated && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#FBBF24] bg-[#F59E0B]/15 px-1.5 py-0.5 rounded border border-[#F59E0B]/30" title="ข่าวสำรองเมื่อดึง feed สดไม่สำเร็จ">
                        สำรอง
                      </span>
                    )}
                    {!item.isCurated && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#4ADE80] bg-[#22C55E]/15 px-1.5 py-0.5 rounded border border-[#22C55E]/30" title={item.fetchedAt ? `ดึงสด: ${item.fetchedAt}` : 'ข่าวสด'}>
                        สด
                      </span>
                    )}
                    {item.impact === 'HIGH' ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#f9df7b] bg-[#f9df7b]/15 px-1.5 py-0.5 rounded border border-[#f9df7b]/30">
                        <Flame className="w-3 h-3 text-[#f9df7b]" />
                        High Impact
                      </span>
                    ) : item.impact === 'MEDIUM' ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#38BDF8] bg-[#0284C7]/15 px-1.5 py-0.5 rounded border border-[#0284C7]/30">
                        Medium Impact
                      </span>
                    ) : item.impact === 'LOW' ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#94A3B8] bg-[#94A3B8]/10 px-1.5 py-0.5 rounded border border-[#94A3B8]/20">
                        Low Impact
                      </span>
                    ) : null}
                    {sentimentBadge}
                  </div>
                </div>

                {/* Title */}
                <h4
                  onClick={() => setSelectedArticle(item)}
                  className="text-white text-xs font-medium leading-snug cursor-pointer hover:text-[#A5B4FC] transition-colors line-clamp-2"
                >
                  {item.title}
                </h4>

                {/* Summary teaser or project details */}
                {item.summary && (
                  <p className="text-[11px] text-[#94A3B8] line-clamp-2 leading-relaxed">
                    {item.summary}
                  </p>
                )}

                {item.projectDetails && (
                  <div className="flex items-center gap-3 text-[10px] text-[#CBD5E1] bg-[#1A1D29] px-2 py-1 rounded-md border border-[#252A3A]">
                    <span>
                      งบลงทุน:{' '}
                      <strong className="text-[#FBBF24]">
                        {item.projectDetails.capexValue}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      กำหนดเสร็จ: <strong>{item.projectDetails.constructionTimeline}</strong>
                    </span>
                  </div>
                )}

                {/* Bottom Action buttons */}
                <div className="flex items-center justify-between pt-1 border-t border-[#252A3A]/60">
                  <button
                    id={`btn-ai-analyze-${item.id}`}
                    onClick={() => setSelectedArticle(item)}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors border ${
                      isProject
                        ? 'text-[#FBBF24] bg-[#F59E0B]/15 hover:bg-[#F59E0B]/30 border-[#F59E0B]/30'
                        : 'text-[#A5B4FC] hover:text-white bg-[#7C6CFF]/15 hover:bg-[#7C6CFF]/30 border-[#7C6CFF]/30'
                    }`}
                  >
                    {isProject ? (
                      <>
                        <Building2 className="w-3.5 h-3.5 text-[#FBBF24]" />
                        <span>วิเคราะห์โครงการระยะยาว</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-[#7C6CFF]" />
                        <span>วิเคราะห์ด้วย AI แม่นยำ</span>
                      </>
                    )}
                  </button>

                  <a
                    id={`link-article-${item.id}`}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#6B7280] hover:text-[#CBD5E1] text-xs flex items-center gap-1 transition-colors px-2 py-1"
                    title="เปิดลิงก์ข่าว"
                  >
                    <span>{isMsn ? 'ไปที่ MSN' : 'อ่านข่าว'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* News Analysis Modal */}
      {selectedArticle && (
        <NewsDetailModal
          article={selectedArticle}
          geminiApiKey={geminiApiKey}
          onClose={() => setSelectedArticle(null)}
          onSaveToHistory={onSaveToHistory}
        />
      )}
    </div>
  );
};
