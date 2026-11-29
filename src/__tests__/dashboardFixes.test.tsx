// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';

import {
  getCryptoDecimals,
  formatCryptoPrice,
  validateTradingSignal,
  momentumLabel,
  INCONSISTENT_SIGNAL_LABEL,
} from '../utils';
import { CryptoCard } from '../components/CryptoCard';
import { ThaiStockCard } from '../components/ThaiStockCard';
import { ForeignStockCard } from '../components/ForeignStockCard';
import {
  buildMomentumSparklinePoints,
  getMomentumDirection,
} from '../components/MomentumSparkline';
import { SystemHealthPanel } from '../components/SystemHealthPanel';
import { SignalDetailModal } from '../components/SignalDetailModal';
import type { TradingSignal, ApiStatusState, ThaiStock, ForeignStock } from '../types';

afterEach(() => {
  cleanup();
  document.body.style.overflow = '';
});

const makeSignal = (over: Partial<TradingSignal> = {}): TradingSignal => ({
  id: 'sig-1',
  symbol: 'BTC',
  base: 'BTC',
  quote: 'USDT',
  type: 'LONG',
  probability: 72,
  timeframe: '1H',
  price: 92450,
  change: 2.4,
  statusText: 'Breakout',
  reason: 'Volume expansion',
  sources: ['Binance'],
  tags: ['Breakout'],
  sl: 89500,
  tp: 98000,
  similarity: 88,
  etfFlow: '+$120M',
  category: 'CRYPTO',
  ...over,
});

const statusFixture = (over: Partial<ApiStatusState> = {}): ApiStatusState => ({
  binanceWs: 'LIVE',
  coinGecko: 'LIVE',
  forex: 'LIVE',
  news: 'LIVE',
  signals: 'LIVE',
  stocks: 'LIVE',
  ...over,
});

describe('getCryptoDecimals / formatCryptoPrice', () => {
  it('scales decimals by price magnitude', () => {
    expect(getCryptoDecimals(0.0000245)).toBe(8); // SHIB
    expect(getCryptoDecimals(0.0099)).toBe(8);
    expect(getCryptoDecimals(0.01)).toBe(4);
    expect(getCryptoDecimals(0.42)).toBe(4);
    expect(getCryptoDecimals(1)).toBe(2);
    expect(getCryptoDecimals(92450)).toBe(2);
  });

  it('never collapses a micro-cap price to $0.00', () => {
    const out = formatCryptoPrice({ price: 0.0000245 });
    expect(out).toBe('$0.00002450');
    expect(out).not.toBe('$0.00');
  });

  it('applies the THB multiplier before choosing decimals', () => {
    // 0.42 * 36.45 = 15.309 → >= 1 → 2 ตำแหน่ง
    expect(formatCryptoPrice({ price: 0.42, mode: 'THB', usdThbRate: 36.45 })).toBe('฿15.31');
    // SHIB ยังต้องไม่หายไปเป็น ฿0.00
    expect(formatCryptoPrice({ price: 0.0000245, mode: 'THB', usdThbRate: 36.45 })).toContain(
      '฿0.000893'
    );
  });

  it('returns "-" for non-finite input instead of NaN strings', () => {
    expect(formatCryptoPrice({ price: Number.NaN })).toBe('-');
    expect(formatCryptoPrice({ price: Number.POSITIVE_INFINITY })).toBe('-');
  });
});

describe('validateTradingSignal', () => {
  it('accepts a consistent LONG (SL < price < TP)', () => {
    const res = validateTradingSignal({ type: 'LONG', price: 100, sl: 95, tp: 110 });
    expect(res.valid).toBe(true);
    expect(res.code).toBe('OK');
  });

  it('accepts a consistent SHORT (TP < price < SL)', () => {
    expect(validateTradingSignal({ type: 'SHORT', price: 100, sl: 105, tp: 90 }).valid).toBe(true);
  });

  it('rejects LONG with SL above price', () => {
    const res = validateTradingSignal({ type: 'LONG', price: 100, sl: 105, tp: 110 });
    expect(res.valid).toBe(false);
    expect(res.code).toBe('INVALID_RANGE');
    expect(res.message).toContain(INCONSISTENT_SIGNAL_LABEL);
  });

  it('rejects LONG with TP below price', () => {
    expect(validateTradingSignal({ type: 'LONG', price: 100, sl: 95, tp: 90 }).valid).toBe(false);
  });

  it('rejects SHORT with inverted levels', () => {
    expect(validateTradingSignal({ type: 'SHORT', price: 100, sl: 95, tp: 90 }).valid).toBe(false);
  });

  it('treats equal levels and non-finite values as invalid', () => {
    expect(validateTradingSignal({ type: 'LONG', price: 100, sl: 100, tp: 100 }).valid).toBe(false);
    expect(validateTradingSignal({ type: 'LONG', price: Number.NaN, sl: 95, tp: 110 }).code).toBe(
      'MISSING_PRICE'
    );
    expect(validateTradingSignal(null).valid).toBe(false);
  });
});

describe('momentumLabel', () => {
  it('always carries the timeframe', () => {
    expect(momentumLabel({ changePct: 2.4, timeframe: '1H' })).toBe('โมเมนตัมบวก (1H)');
    expect(momentumLabel({ changePct: -1.1, timeframe: '4H' })).toBe('โมเมนตัมชะลอ (4H)');
  });

  it('flags the contradiction with the signal direction', () => {
    expect(momentumLabel({ changePct: 2.4, timeframe: '1H', direction: 'SHORT' })).toBe(
      'โมเมนตัมบวก (1H) แต่แนวโน้มหลักยังเป็นขาลง'
    );
    expect(momentumLabel({ changePct: -2.4, timeframe: '1D', direction: 'LONG' })).toBe(
      'โมเมนตัมชะลอ (1D) แต่แนวโน้มหลักยังเป็นขาขึ้น'
    );
  });

  it('degrades gracefully without data', () => {
    expect(momentumLabel({ changePct: Number.NaN, timeframe: '1H' })).toBe('โมเมนตัมยังไม่ชัดเจน');
  });
});

describe('CryptoCard — price & signal integrity', () => {
  const noop = () => {};

  it('shows micro-cap prices with 8 decimals', () => {
    render(
      <CryptoCard
        signal={makeSignal({ symbol: 'SHIB', base: 'SHIB', price: 0.0000245, sl: 0.000023, tp: 0.000028 })}
        isWatchlisted={false}
        useThb={false}
        onToggleWatchlist={noop}
        onSelect={noop}
      />
    );
    expect(screen.getByText('$0.00002450')).toBeTruthy();
    expect(screen.queryByText('$0.00')).toBeNull();
  });

  it('replaces inverted SL/TP with the inconsistency warning', () => {
    render(
      <CryptoCard
        signal={makeSignal({ type: 'LONG', price: 100, sl: 110, tp: 120 })}
        isWatchlisted={false}
        useThb={false}
        onToggleWatchlist={noop}
        onSelect={noop}
      />
    );
    expect(screen.getByText(INCONSISTENT_SIGNAL_LABEL)).toBeTruthy();
    expect(screen.queryByText(/SL:/)).toBeNull();
    expect(screen.queryByText(/TP:/)).toBeNull();
  });
});

describe('SystemHealthPanel', () => {
  it('is collapsed by default but still summarises health', () => {
    render(<SystemHealthPanel status={statusFixture()} onRefresh={() => {}} />);
    const toggle = screen.getByRole('button', { name: /System Health/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByTestId('system-health-summary').textContent).toContain('6/6 LIVE');
    expect(screen.queryByText('API สถานะ • Error Handling')).toBeNull();
  });

  it('expands to the original API status card and collapses again', () => {
    render(<SystemHealthPanel status={statusFixture({ news: 'FALLBACK' })} onRefresh={() => {}} />);
    const toggle = screen.getByRole('button', { name: /System Health/ });
    expect(screen.getByTestId('system-health-summary').textContent).toContain('สำรอง');

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('API สถานะ • Error Handling')).toBeTruthy();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('API สถานะ • Error Handling')).toBeNull();
  });
});

describe('SignalDetailModal — inconsistent signal', () => {
  it('hides the SL/TP numbers and shows the warning', () => {
    render(
      <SignalDetailModal
        signal={makeSignal({ type: 'LONG', price: 100, sl: 112, tp: 90, change: -1.2 })}
        useThb={false}
        geminiApiKey=""
        onDismiss={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'SL / TP' }));
    expect(screen.getByTestId('signal-inconsistent-warning')).toBeTruthy();
    expect(screen.queryByText('Stop Loss (SL)')).toBeNull();
  });

  it('shows momentum with timeframe and contradiction note', () => {
    render(
      <SignalDetailModal
        signal={makeSignal({ type: 'SHORT', change: 3.1, timeframe: '1H' })}
        useThb={false}
        geminiApiKey=""
        onDismiss={() => {}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'เทคนิคอล' }));
    expect(screen.getByTestId('momentum-label').textContent).toBe(
      'โมเมนตัมบวก (1H) แต่แนวโน้มหลักยังเป็นขาลง'
    );
  });
});

describe('Asset cards — mini-sparkline & directional momentum indicators', () => {
  const noop = () => {};

  it('computes direction and monotonic endpoint slope from percentage change', () => {
    expect(getMomentumDirection(2.5)).toBe('UP');
    expect(getMomentumDirection(-1.8)).toBe('DOWN');
    expect(getMomentumDirection(0)).toBe('FLAT');

    const upPts = buildMomentumSparklinePoints({ change: 3.4, symbol: 'BTC' });
    expect(upPts).toHaveLength(7);
    expect(upPts[upPts.length - 1]).toBeGreaterThan(upPts[0]);

    const downPts = buildMomentumSparklinePoints({ change: -3.4, symbol: 'BTC' });
    expect(downPts[downPts.length - 1]).toBeLessThan(downPts[0]);

    const flatPts = buildMomentumSparklinePoints({ change: 0, symbol: 'BTC' });
    expect(flatPts.every((v) => v === 0.5)).toBe(true);
  });

  it('renders mini-sparkline and directional icon on CryptoCard for UP and DOWN changes', () => {
    const { rerender } = render(
      <CryptoCard
        signal={makeSignal({ symbol: 'BTC', change: 4.2 })}
        isWatchlisted={false}
        useThb={false}
        onToggleWatchlist={noop}
        onSelect={noop}
      />
    );
    expect(screen.getByTestId('momentum-sparkline-btc').getAttribute('data-direction')).toBe('UP');
    expect(screen.getByTestId('momentum-icon-btc').getAttribute('data-direction')).toBe('UP');

    rerender(
      <CryptoCard
        signal={makeSignal({ symbol: 'BTC', change: -2.75 })}
        isWatchlisted={false}
        useThb={false}
        onToggleWatchlist={noop}
        onSelect={noop}
      />
    );
    expect(screen.getByTestId('momentum-sparkline-btc').getAttribute('data-direction')).toBe('DOWN');
    expect(screen.getByTestId('momentum-icon-btc').getAttribute('data-direction')).toBe('DOWN');
  });

  it('renders mini-sparkline and directional icon on ThaiStockCard', () => {
    const ptt: ThaiStock = {
      symbol: 'PTT',
      name: 'ปตท.',
      nameEn: 'PTT Public Company Limited',
      sector: 'Energy',
      price: 33.5,
      change: -1.47,
      volume: 45_200_000,
      pe: 10.2,
      dividendYield: 5.8,
      marketCap: '956B',
      isLive: true,
    };

    const { rerender } = render(
      <ThaiStockCard
        stock={ptt}
        isWatchlisted={false}
        onToggleWatchlist={noop}
        onSelect={noop}
      />
    );
    expect(screen.getByTestId('momentum-sparkline-ptt').getAttribute('data-direction')).toBe('DOWN');
    expect(screen.getByTestId('momentum-icon-ptt').getAttribute('data-direction')).toBe('DOWN');

    rerender(
      <ThaiStockCard
        stock={{ ...ptt, change: 2.15 }}
        isWatchlisted={false}
        onToggleWatchlist={noop}
        onSelect={noop}
      />
    );
    expect(screen.getByTestId('momentum-sparkline-ptt').getAttribute('data-direction')).toBe('UP');
    expect(screen.getByTestId('momentum-icon-ptt').getAttribute('data-direction')).toBe('UP');
  });

  it('renders mini-sparkline and directional icon on ForeignStockCard including FLAT 0%', () => {
    const nvda: ForeignStock = {
      symbol: 'NVDA',
      name: 'NVIDIA Corporation',
      sector: 'Semiconductors',
      price: 138.4,
      change: 3.12,
      volume: 52_000_000,
      pe: 48.5,
      marketCap: '$3.4T',
      high52w: 152,
      low52w: 75,
      isLive: true,
    };

    const { rerender } = render(
      <ForeignStockCard
        stock={nvda}
        isWatchlisted={false}
        onToggleWatchlist={noop}
        onSelect={noop}
      />
    );
    expect(screen.getByTestId('momentum-sparkline-nvda').getAttribute('data-direction')).toBe('UP');
    expect(screen.getByTestId('momentum-icon-nvda').getAttribute('data-direction')).toBe('UP');

    rerender(
      <ForeignStockCard
        stock={{ ...nvda, change: 0 }}
        isWatchlisted={false}
        onToggleWatchlist={noop}
        onSelect={noop}
      />
    );
    expect(screen.getByTestId('momentum-sparkline-nvda').getAttribute('data-direction')).toBe('FLAT');
    expect(screen.getByTestId('momentum-icon-nvda').getAttribute('data-direction')).toBe('FLAT');
  });
});

