import { describe, expect, it } from 'vitest';
import { fetchPrices, formatGp, midPrice, toPriceTable, unitPrice } from './prices';

describe('midPrice', () => {
  it('averages high and low', () => expect(midPrice({ high: 110, low: 90 })).toBe(100));
  it('uses whichever side exists', () => expect(midPrice({ high: null, low: 90 })).toBe(90));
  it('returns null with no data', () => expect(midPrice({ high: null, low: null })).toBeNull());
});

describe('unitPrice', () => {
  const prices = toPriceTable({ data: { '10348': { high: 1_000_000_000, low: 900_000_000 } } });
  it('looks items up by GE id', () => expect(unitPrice('3rd Age platebody', prices)).toBe(950_000_000));
  it('values coins at 1', () => expect(unitPrice('Coins', null)).toBe(1));
  it('returns null for untradeables', () => expect(unitPrice('Clue scroll (master)', prices)).toBeNull());
  it('returns null when prices have not loaded', () => expect(unitPrice('3rd Age platebody', null)).toBeNull());
});

describe('fetchPrices', () => {
  it('parses and caches the latest prices', async () => {
    sessionStorage.clear();
    let calls = 0;
    const fake = (async () => {
      calls++;
      return new Response(JSON.stringify({ data: { '2': { high: 10, low: 6 } } }));
    }) as typeof fetch;
    expect(await fetchPrices(fake)).toEqual({ '2': 8 });
    expect(await fetchPrices(fake)).toEqual({ '2': 8 });
    expect(calls).toBe(1);
  });
});

describe('formatGp', () => {
  it('formats like the game', () => {
    expect(formatGp(999)).toBe('999');
    expect(formatGp(12_345)).toBe('12,345');
    expect(formatGp(250_000)).toBe('250K');
    expect(formatGp(2_880_000)).toBe('2.88M');
    expect(formatGp(12_500_000)).toBe('12.5M');
    expect(formatGp(1_250_000_000)).toBe('1.25B');
    expect(formatGp(950_000_000)).toBe('950M');
  });
});
