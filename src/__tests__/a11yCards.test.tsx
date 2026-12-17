// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { CryptoCard } from '../components/CryptoCard';
import { ForexCard } from '../components/ForexCard';
import { StockCardShell } from '../components/stocks/StockCardShell';
import type { CryptoCoin, ForexPair, TradingSignal } from '../types';

const signal: TradingSignal = {
  id: 'sig-btc',
  symbol: 'BTC',
  base: 'BTC',
  quote: 'USDT',
  type: 'LONG',
  probability: 78,
  timeframe: '1-7d',
  price: 70000,
  change: 1.2,
  statusText: 'ok',
  reason: 'momentum',
  sources: ['Binance'],
  tags: [],
  sl: 68000,
  tp: 74000,
  similarity: 0.8,
  etfFlow: '-$82M',
} as TradingSignal;

const coin = {
  id: 'btc',
  symbol: 'BTC',
  name: 'Bitcoin',
  binanceSymbol: 'BTCUSDT',
  price: 70000,
  change: 1.2,
} as CryptoCoin;

const forex = { pair: 'USD/THB', price: 36.45, change: -0.15 } as ForexPair;

const noop = () => {};

afterEach(cleanup);

const shell = (onSelect: () => void) => (
  <StockCardShell
    symbol="PTT"
    name="ปตท."
    accent="amber"
    badgeLabel="SET50"
    priceText="฿34.50"
    change={0.6}
    stats={[]}
    sector="พลังงาน"
    isWatchlisted={false}
    onToggleWatchlist={noop}
    onSelect={onSelect}
  />
);

describe('clickable market cards are keyboard reachable', () => {
  it('crypto card exposes a real focusable button', () => {
    const onSelect = vi.fn();
    render(
      <CryptoCard
        signal={signal}
        coin={coin}
        isWatchlisted={false}
        useThb={false}
        onToggleWatchlist={noop}
        onSelect={onSelect}
      />
    );
    const button = screen.getByRole('button', { name: /เปิดรายละเอียดสัญญาณ BTC/ });
    button.focus();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('forex card exposes a real focusable button', () => {
    const onSelect = vi.fn();
    render(
      <ForexCard forex={forex} isWatchlisted={false} onToggleWatchlist={noop} onSelect={onSelect} />
    );
    const button = screen.getByRole('button', { name: /เปิดรายละเอียด USD\/THB/ });
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('stock card (SET / US shell) exposes a real focusable button', () => {
    const onSelect = vi.fn();
    render(shell(onSelect));
    const button = screen.getByRole('button', { name: /เปิดรายละเอียด PTT/ });
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('the hidden door does not swallow the watchlist star click', () => {
    const onSelect = vi.fn();
    const onToggle = vi.fn();
    render(
      <CryptoCard
        signal={signal}
        coin={coin}
        isWatchlisted={false}
        useThb={false}
        onToggleWatchlist={onToggle}
        onSelect={onSelect}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /เพิ่ม BTC ลง Watchlist/ }));
    expect(onToggle).toHaveBeenCalledWith('BTC');
    expect(onSelect).not.toHaveBeenCalled();
  });
});
