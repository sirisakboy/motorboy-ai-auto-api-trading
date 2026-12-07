import { describe, expect, it } from 'vitest';
import {
  canonicalNewsCategory,
  inferNewsCategory,
  newsCategoryLabel,
} from './newsTaxonomy';

describe('News Intelligence taxonomy', () => {
  it('maps legacy categories to canonical categories', () => {
    expect(canonicalNewsCategory('YAHOO_WORLD')).toBe('GLOBAL');
    expect(canonicalNewsCategory('FOREX')).toBe('FOREX_MACRO');
    expect(canonicalNewsCategory('MACRO')).toBe('ECONOMY');
  });

  it('infers central-bank news from Thai headlines', () => {
    expect(inferNewsCategory('กนง. มีมติคงดอกเบี้ยนโยบาย', undefined, 'GLOBAL'))
      .toBe('CENTRAL_BANKS');
  });

  it('infers digital-asset news from English headlines', () => {
    expect(inferNewsCategory('Bitcoin and Ethereum market update', undefined, 'GLOBAL'))
      .toBe('CRYPTO');
  });

  it('uses the supplied fallback when no rule matches', () => {
    expect(inferNewsCategory('Local community event announced', undefined, 'THAILAND'))
      .toBe('THAILAND');
  });

  it('uses canonical labels for legacy categories', () => {
    expect(newsCategoryLabel('FOREX')).toBe('ค่าเงินและมหภาค');
  });
});
