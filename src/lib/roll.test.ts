import { describe, expect, it } from 'vitest';
import { TIERS, TIER_DATA, itemInfo } from './data';
import { openCasket, pickWeighted, seededRng, stackRewards } from './roll';

describe('openCasket', () => {
  it.each(TIERS)('%s gives a roll count within the tier range', (tier) => {
    const rng = seededRng(1);
    const [min, max] = TIER_DATA[tier].rolls;
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const perRoll = openCasket(tier, rng).rewards.filter((r) => r.table !== 'tertiary').length;
      expect(perRoll).toBeGreaterThanOrEqual(min);
      expect(perRoll).toBeLessThanOrEqual(max);
      seen.add(perRoll);
    }
    expect(seen.size).toBe(max - min + 1);
  });

  it.each(TIERS)('%s only awards items from its own tables, in range', (tier) => {
    const rng = seededRng(2);
    const all = [...TIER_DATA[tier].entries, ...TIER_DATA[tier].tertiary];
    for (let i = 0; i < 200; i++) {
      for (const r of openCasket(tier, rng).rewards) {
        const matches = all.filter((e) => e.name === r.name && e.table === r.table);
        expect(matches.length).toBeGreaterThan(0);
        const min = Math.min(...matches.map((m) => m.minQty));
        const max = Math.max(...matches.map((m) => m.maxQty));
        expect(r.quantity).toBeGreaterThanOrEqual(min);
        expect(r.quantity).toBeLessThanOrEqual(max);
      }
    }
  });

  // Regression: the 2018 version compared floor(random * n) to n, so uniques never dropped.
  it.each(TIERS)('%s drops uniques at close to the wiki rate', (tier) => {
    const rng = seededRng(3);
    const uniqueChance = TIER_DATA[tier].entries
      .filter((e) => e.table === 'unique')
      .reduce((s, e) => s + e.chance, 0);
    const total = TIER_DATA[tier].entries.reduce((s, e) => s + e.chance, 0);
    let rolls = 0;
    let uniques = 0;
    for (let i = 0; i < 20000; i++) {
      for (const r of openCasket(tier, rng).rewards) {
        if (r.table === 'tertiary') continue;
        rolls++;
        if (r.table === 'unique') uniques++;
      }
    }
    const expected = uniqueChance / total;
    expect(uniques).toBeGreaterThan(0);
    expect(Math.abs(uniques / rolls - expected)).toBeLessThan(expected * 0.1);
  });
});

describe('pickWeighted', () => {
  it('respects weights', () => {
    const entries = [
      { name: 'a', minQty: 1, maxQty: 1, noted: false, chance: 0.9, rate: '9/10', table: 'common' as const },
      { name: 'b', minQty: 1, maxQty: 1, noted: false, chance: 0.1, rate: '1/10', table: 'unique' as const },
    ];
    const rng = seededRng(4);
    let b = 0;
    for (let i = 0; i < 10000; i++) if (pickWeighted(entries, rng).name === 'b') b++;
    expect(b / 10000).toBeGreaterThan(0.08);
    expect(b / 10000).toBeLessThan(0.12);
  });
});

describe('stackRewards', () => {
  it('merges duplicates and sums quantities', () => {
    const stacked = stackRewards([
      { name: 'Coins', quantity: 100, noted: false, table: 'shared', rate: '1/1' },
      { name: 'Law rune', quantity: 5, noted: false, table: 'common', rate: '1/1' },
      { name: 'Coins', quantity: 50, noted: false, table: 'shared', rate: '1/1' },
    ]);
    expect(stacked).toHaveLength(2);
    expect(stacked.find((r) => r.name === 'Coins')?.quantity).toBe(150);
  });
});

describe('reward data', () => {
  it.each(TIERS)('%s per-roll rates add up to about 100%%', (tier) => {
    const total = TIER_DATA[tier].entries.reduce((s, e) => s + e.chance, 0);
    expect(total).toBeGreaterThan(0.99);
    expect(total).toBeLessThan(1.01);
  });

  it('includes every tier with uniques', () => {
    for (const tier of TIERS) expect(TIER_DATA[tier].entries.some((e) => e.table === 'unique')).toBe(true);
  });

  it('knows a GE id for nearly every item', () => {
    const names = new Set(TIERS.flatMap((t) => [...TIER_DATA[t].entries, ...TIER_DATA[t].tertiary].map((e) => e.name)));
    const missing = [...names].filter((n) => itemInfo(n).id === null);
    expect(missing.length).toBeLessThan(names.size * 0.05);
  });
});
