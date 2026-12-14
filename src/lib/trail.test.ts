import { describe, expect, it } from 'vitest';
import { TIERS } from './data';
import { seededRng } from './roll';
import { TRAIL_STEPS, formatDuration, generateTrail } from './trail';

describe('generateTrail', () => {
  it.each(TIERS)('%s has a step count in the game range and a positive time', (tier) => {
    const rng = seededRng(7);
    const [min, max] = TRAIL_STEPS[tier];
    for (let i = 0; i < 300; i++) {
      const t = generateTrail(tier, rng);
      expect(t.steps.length).toBeGreaterThanOrEqual(min);
      expect(t.steps.length).toBeLessThanOrEqual(max);
      expect(t.minutes).toBe(t.steps.reduce((s, st) => s + st.minutes, 0));
      expect(t.steps.every((s) => s.minutes >= 1)).toBe(true);
    }
  });

  it('makes master clues take longer than beginner clues on average', () => {
    const rng = seededRng(8);
    const avg = (tier: 'beginner' | 'master') =>
      Array.from({ length: 500 }, () => generateTrail(tier, rng).minutes).reduce((a, b) => a + b) / 500;
    expect(avg('master')).toBeGreaterThan(avg('beginner') * 3);
  });
});

describe('formatDuration', () => {
  it('formats minutes, hours and days', () => {
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(65)).toBe('1h 05m');
    expect(formatDuration(60 * 27 + 5)).toBe('1d 3h');
  });
});
