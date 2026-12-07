import React from 'react';

/**
 * Phase 2 — News Intelligence structural layout.
 * Static Tailwind v4 markup only; data, state, and AI behavior are integrated in Phase 3.
 */
export const NewsIntelligenceLayout: React.FC = () => {
  return (
    <main
      aria-label="News Intelligence"
      data-testid="news-intelligence-layout"
      className="min-h-dvh w-full bg-[#0b1120] px-3 py-4 text-[#e5e7eb] sm:px-5 lg:px-7"
    >
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300/80">
              MotorBoy Intelligence
            </p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-100 sm:text-2xl">
              News Intelligence
            </h1>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-400">
              วิเคราะห์บริบทข่าว ตรวจสอบหลักฐาน และติดตามผลกระทบที่อาจเกี่ยวข้อง
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <span className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300">
              Source status: —
            </span>
            <span className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300">
              Updated: —
            </span>
          </div>
        </header>

        <section aria-label="News overview" className="flex flex-wrap gap-3">
          {[
            ['Verified sources', '—'],
            ['Related events', '—'],
            ['Conflicting reports', '—'],
            ['Stale articles', '—'],
          ].map(([label, value]) => (
            <article
              key={label}
              className="min-w-[140px] flex-1 rounded-xl border border-white/10 bg-[#111a2b] p-3"
            >
              <p className="text-xs text-slate-400">{label}</p>
              <p className="mt-2 text-xl font-semibold tabular-nums text-slate-100">{value}</p>
            </article>
          ))}
        </section>

        <section
          aria-label="News filters"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#111a2b] p-3"
        >
          <div className="min-w-[180px] flex-1">
            <label htmlFor="news-search" className="sr-only">Search news</label>
            <input
              id="news-search"
              type="search"
              placeholder="ค้นหาข่าว บริษัท ประเทศ หรือเหตุการณ์"
              className="h-10 w-full rounded-lg border border-white/10 bg-[#0b1120] px-3 text-sm text-slate-100 outline-none placeholder:text-slate-500"
            />
          </div>
          <div className="flex shrink-0 flex-wrap gap-2" aria-label="News category filters">
            {['ทั้งหมด', 'ไทย', 'เอเชีย', 'เศรษฐกิจโลก', 'ธนาคารกลาง', 'บริษัท', 'พลังงาน', 'เทคโนโลยี'].map((item) => (
              <span
                key={item}
                className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300"
              >
                {item}
              </span>
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-4 xl:flex-row">
          <section aria-label="News feed" className="flex min-w-0 flex-[1.2] flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-100">ข่าวและเหตุการณ์ล่าสุด</h2>
              <span className="text-xs text-slate-500">เรียงตามเวลาที่เผยแพร่</span>
            </div>

            <article className="rounded-xl border border-white/10 bg-[#111a2b] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-cyan-300">SOURCE · CATEGORY</span>
                <span className="text-xs text-slate-500">Published: — · Fetched: —</span>
              </div>
              <h3 className="mt-3 text-sm font-semibold leading-6 text-slate-100">
                News headline placeholder
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                สรุปข้อเท็จจริงจากเนื้อหาต้นฉบับ โดยแยกข้อมูลที่ยืนยันแล้วออกจากข้อสันนิษฐาน
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-md border border-white/10 px-2 py-1 text-[11px] text-slate-400">Sentiment: —</span>
                <span className="rounded-md border border-white/10 px-2 py-1 text-[11px] text-slate-400">Potential impact: —</span>
                <span className="rounded-md border border-white/10 px-2 py-1 text-[11px] text-slate-400">Verification: —</span>
              </div>
            </article>

            <article className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-4">
              <p className="text-xs font-medium text-slate-400">RELATED EVENT</p>
              <h3 className="mt-2 text-sm font-semibold text-slate-200">Event timeline placeholder</h3>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                รวมข่าวที่กล่าวถึงเหตุการณ์เดียวกัน พร้อมลำดับเวลาและความแตกต่างของรายงาน
              </p>
            </article>
          </section>

          <aside aria-label="AI evidence analysis" className="flex min-w-0 flex-1 flex-col gap-3">
            <section className="rounded-xl border border-cyan-300/20 bg-[#101d2e] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">AI Evidence Analysis</h2>
                <span className="rounded-md border border-cyan-300/20 bg-cyan-300/5 px-2 py-1 text-[11px] text-cyan-200">
                  Evidence-based
                </span>
              </div>
              <div className="mt-4 flex flex-col gap-3">
                <div className="rounded-lg border border-white/10 bg-[#0b1120]/70 p-3">
                  <p className="text-xs text-slate-400">ข้อเท็จจริงที่ตรวจพบ</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">—</p>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#0b1120]/70 p-3">
                  <p className="text-xs text-slate-400">บริบทและเหตุ–ผลที่เป็นไปได้</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">—</p>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#0b1120]/70 p-3">
                  <p className="text-xs text-slate-400">ผลกระทบที่อาจเกี่ยวข้อง</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">—</p>
                </div>
                <div className="rounded-lg border border-amber-300/20 bg-amber-300/[0.04] p-3">
                  <p className="text-xs text-amber-200">ข้อจำกัด / ข้อมูลที่ยังไม่ยืนยัน</p>
                  <p className="mt-2 text-sm leading-6 text-slate-400">—</p>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-white/10 bg-[#111a2b] p-4">
              <h2 className="text-sm font-semibold text-slate-100">Evidence Confidence</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                คะแนนจากคุณภาพแหล่งข่าว ความใหม่ และการยืนยันข้ามแหล่ง ไม่ใช่โอกาสที่ราคาจะเคลื่อนไหว
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-0 rounded-full bg-cyan-300" />
              </div>
              <div className="mt-2 flex justify-between text-xs text-slate-500">
                <span>Insufficient evidence</span>
                <span>—</span>
              </div>
            </section>

            <section className="rounded-xl border border-white/10 bg-[#111a2b] p-4">
              <h2 className="text-sm font-semibold text-slate-100">Source Health</h2>
              <div className="mt-3 flex flex-col gap-2">
                {['Official sources', 'International media', 'Regional media'].map((item) => (
                  <div key={item} className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-400">{item}</span>
                    <span className="text-slate-500">Status: —</span>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>

        <footer className="border-t border-white/10 pt-3 text-xs leading-5 text-slate-500">
          AI-generated context is informational. ตรวจสอบข่าวต้นฉบับและความไม่แน่นอนก่อนนำข้อมูลไปใช้งาน
        </footer>
      </div>
    </main>
  );
};
