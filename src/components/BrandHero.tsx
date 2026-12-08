import React from 'react';

interface BrandHeroProps {
  onOpenAI: () => void;
}

export const BrandHero: React.FC<BrandHeroProps> = ({ onOpenAI }) => (
  <section
    aria-labelledby="brand-hero-title"
    className="relative isolate mx-auto w-full max-w-7xl overflow-hidden px-4 pt-5 sm:px-6 sm:pt-7"
  >
    <div className="pointer-events-none absolute inset-x-4 inset-y-5 -z-10 rounded-[2rem] bg-[radial-gradient(ellipse_at_18%_35%,rgba(157,78,221,0.18),transparent_48%),radial-gradient(ellipse_at_82%_70%,rgba(0,217,255,0.10),transparent_42%)]" />
    <div className="relative grid min-h-[19rem] grid-cols-1 items-center gap-5 overflow-hidden rounded-[1.75rem] border border-[#9D4EDD]/25 bg-[#11111F]/95 px-5 py-6 shadow-[0_18px_60px_rgba(0,0,0,0.24)] sm:min-h-[22rem] sm:grid-cols-[minmax(0,1.15fr)_minmax(15rem,0.85fr)] sm:px-8 lg:px-10">
      <div className="relative z-10 min-w-0">
        <div className="mb-4 flex h-11 w-52 max-w-full items-center">
          <img
            src="/brand/motorboy-logo-dark.png"
            alt="MotorBoy"
            width="256"
            height="64"
            decoding="async"
            className="h-full w-full object-contain object-left"
          />
        </div>
        <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#00D9FF]/25 bg-[#00D9FF]/[0.07] px-3 py-1 text-[10px] font-bold tracking-[0.18em] text-[#78E8FA]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#00D9FF]" />
          RACING <span className="text-white/30">•</span> TECH <span className="text-white/30">•</span> AI
        </p>
        <h1
          id="brand-hero-title"
          className="max-w-2xl text-balance text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl lg:text-[2.65rem]"
        >
          MOTORBOY AI
          <span className="block bg-gradient-to-r from-[#C77DFF] via-[#9D4EDD] to-[#FF2E63] bg-clip-text text-transparent">
            AUTO API TRADING
          </span>
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#A0A0B2] sm:text-[15px]">
          Market intelligence across crypto, forex and global equities — with live data,
          news context and AI-assisted research in one workspace.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href="#market-dashboard"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-gradient-to-r from-[#9D4EDD] to-[#7B35BD] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_24px_rgba(157,78,221,0.22)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(157,78,221,0.3)]"
          >
            Explore Dashboard
          </a>
          <button
            type="button"
            onClick={onOpenAI}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#C77DFF]/35 bg-[#C77DFF]/[0.07] px-5 py-2.5 text-sm font-semibold text-[#E7C9FF] hover:border-[#C77DFF]/70 hover:bg-[#C77DFF]/[0.12]"
          >
            Open AI Assistant
          </button>
        </div>
        <p className="mt-4 text-[10px] font-mono tracking-wide text-[#74748A]">
          MULTI-ASSET INTELLIGENCE <span className="px-1.5 text-[#9D4EDD]">/</span> BUILT FOR CLARITY
        </p>
      </div>

      <div className="relative flex min-h-[13rem] items-end justify-center sm:min-h-[19rem] sm:justify-end">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-5 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-[#9D4EDD]/20 blur-3xl sm:left-[58%] sm:h-56 sm:w-56"
        />
        <img
          src="/brand/motorboy-mascot.png"
          alt="MotorBoy brand character"
          width="221"
          height="720"
          decoding="async"
          fetchPriority="high"
          className="relative z-10 h-[15rem] w-auto max-w-full object-contain object-bottom drop-shadow-[0_12px_32px_rgba(157,78,221,0.22)] sm:h-[19rem] lg:h-[21rem]"
        />
        <div className="absolute bottom-4 right-2 z-20 rounded-xl border border-[#00D9FF]/25 bg-[#0C0C14]/85 px-3 py-2 shadow-lg backdrop-blur">
          <p className="text-[9px] font-bold tracking-[0.16em] text-[#00D9FF]">MOTORBOY AI</p>
          <p className="mt-0.5 text-[10px] text-[#D8D5E3]">Your market co-pilot</p>
        </div>
      </div>
    </div>
  </section>
);

export default BrandHero;
