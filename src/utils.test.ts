import test from 'node:test';
import assert from 'node:assert/strict';
import { getLiveUsdThb, formatPrice, getDecimals } from './utils';
import { determineRiskStatus, DEFAULT_THRESHOLDS } from './services/drawdownService';

test('getLiveUsdThb returns live rate when available and falls back otherwise', () => {
  const live = getLiveUsdThb([{ pair: 'USD/THB', price: 34.12, isLive: true }]);
  assert.equal(live.rate, 34.12);
  assert.equal(live.isLive, true);

  const fallback = getLiveUsdThb([]);
  assert.equal(fallback.rate, 36.45);
  assert.equal(fallback.isLive, false);
});

test('getDecimals handles crypto micro-prices, forex, and standard quotes', () => {
  assert.equal(getDecimals(0.0000245), 7);
  assert.equal(getDecimals(1.0845, true), 4);
  assert.equal(getDecimals(92450), 2);
});

test('formatPrice formats USD and THB modes accurately', () => {
  assert.equal(formatPrice({ price: 100, mode: 'USD' }), '$100.00');
  assert.equal(formatPrice({ price: 1.0845, isForex: true, mode: 'USD' }), '1.0845');
});

test('determineRiskStatus classifies drawdowns against thresholds', () => {
  assert.equal(determineRiskStatus(-5, DEFAULT_THRESHOLDS), 'NORMAL');
  assert.equal(determineRiskStatus(-12, DEFAULT_THRESHOLDS), 'WARNING');
  assert.equal(determineRiskStatus(-25, DEFAULT_THRESHOLDS), 'CRITICAL');
  assert.equal(determineRiskStatus(-40, DEFAULT_THRESHOLDS), 'EXTREME');
});
