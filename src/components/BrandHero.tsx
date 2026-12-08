import React from 'react';

interface BrandHeroProps {
  onOpenAI: () => void;
}

/**
 * Phase 2: structural Hero layout only.
 * The hero art slot is intentionally separate from MascotOverlay: the existing
 * full-body mascot asset is reserved for the draggable AI companion.
 */
export const BrandHero: React.FC<BrandHeroProps> = ({ onOpenAI }) => (
  <section
    aria-labelledby="brand-hero-title"
    className="relative isolate mx-auto w-full max-w-7xl overflow-hidden px-4 pt-5 sm:px-6 sm:pt-7"
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-4 inset-y-5 -z-10 rounded-[2rem] bg-[radial-gradient(ellipse_at_18%_35%,rgb(157_78_221_/_14%),transparent_48%),radial-gradient(ellipse_at_82%_70%,rgb(0_217_255_/_8%),transparent_42%)]"
    />

    <div className="relative grid min-h-[32rem] grid-cols-1 items-center gap-6 overflow-hidden rounded-[1.75rem] border border-[var(--mb-border)] bg-[var(--mb-surface)]/95 px-5 py-6 shadow-[0_18px_60px_rgb(0_0_0_/_22%)] sm:min-h-[25rem] sm:px-8 sm:py-8 md:grid-cols-[minmax(0,1.1fr)_minmax(16rem,0.9fr)] lg:gap-8 lg:px-10">
      <div className="relative z-10 min-w-0">
        <div className="mb-4 flex h-10 w-56 max-w-full items-center sm:h-11 sm:w-64">
          <img
            src="/brand/motorboy-logo-dark.png"
            alt="MotorBoy"
            width="300"
            height="66"
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-contain object-left"
          />
        </div>

        <p className="mb-3 inline-flex min-h-7 items-center gap-2 rounded-full border border-[var(--mb-cyan)]/25 bg-[var(--mb-cyan)]/[0.07] px-3 py-1 text-[10px] font-bold tracking-[0.18em] text-[#78E8FA]">
          <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--mb-cyan)]" />
          RACING <span className="text-white/30">•</span> TECH <span className="text-white/30">•</span> AI
        </p>

        <h1
          id="brand-hero-title"
          className="max-w-2xl text-balance text-[clamp(1.8rem,5vw,3.15rem)] font-black leading-[1.08] tracking-tight text-[var(--mb-text)]"
        >
          MOTORBOY AI
          <span className="mb-gradient-text block">AUTO API TRADING</span>
        </h1>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--mb-muted)] sm:text-[15px]">
          Market intelligence across crypto, forex and global equities — with live data,
          news context and AI-assisted research in one workspace.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href="#market-dashboard"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-[var(--mb-primary)] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_24px_rgb(157_78_221_/_20%)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgb(157_78_221_/_28%)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mb-secondary)]"
          >
            Explore Dashboard
          </a>
          <button
            type="button"
            onClick={onOpenAI}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-[var(--mb-secondary)]/35 bg-[var(--mb-secondary)]/[0.07] px-5 py-2.5 text-sm font-semibold text-[#E7C9FF] hover:border-[var(--mb-secondary)]/70 hover:bg-[var(--mb-secondary)]/[0.12] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mb-secondary)]"
          >
            Open AI Assistant
          </button>
        </div>

        <p className="mt-5 text-[10px] font-mono tracking-wide text-[var(--mb-muted)]/75">
          MULTI-ASSET INTELLIGENCE <span className="px-1.5 text-[var(--mb-secondary)]">/</span> BUILT FOR CLARITY
        </p>
      </div>

      <div
        aria-label="MotorBoy AI character artwork area"
        className="relative isolate flex min-h-[15rem] min-w-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--mb-border)] bg-[radial-gradient(ellipse_at_50%_45%,rgb(157_78_221_/_12%),transparent_62%),linear-gradient(145deg,rgb(20_20_38_/_85%),rgb(12_12_20_/_96%))] px-4 py-6 sm:min-h-[18rem] md:min-h-[21rem]"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-4 rounded-xl border border-dashed border-[var(--mb-secondary)]/20" />
        <div aria-hidden="true" className="pointer-events-none absolute h-40 w-40 rounded-full border border-[var(--mb-cyan)]/15 sm:h-52 sm:w-52" />
        <div aria-hidden="true" className="pointer-events-none absolute h-28 w-28 rounded-full border border-[var(--mb-secondary)]/20 sm:h-36 sm:w-36" />
        <div className="relative z-10 flex max-w-xs flex-col items-center text-center">
          <img
            src="/brand/motorboy-mark.svg"
            alt=""
            aria-hidden="true"
            width="100"
            height="100"
            decoding="async"
            className="mb-4 aspect-square h-16 w-16 shrink-0 object-contain opacity-90 sm:h-20 sm:w-20"
          />
          <p className="text-[10px] font-bold tracking-[0.2em] text-[var(--mb-cyan)]">
            HERO CHARACTER
          </p>
          <p className="mt-2 text-sm font-semibold text-[var(--mb-text)]">
            MotorBoy AI Co-Pilot
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--mb-muted)]">
            Dedicated character artwork slot — kept separate from the floating assistant.
          </p>
        </div>
        <span className="absolute bottom-3 right-4 text-[9px] font-mono tracking-[0.16em] text-[var(--mb-muted)]/60">
          CHARACTER ART / 8 STATES
        </span>
      </div>
    </div>
  </section>
);

export default BrandHero;
