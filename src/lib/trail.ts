import type { Tier } from './data';
import type { Rng } from './roll';

/**
 * A made-up treasure trail for flavour: how many steps the clue had and
 * roughly how long each took. Step counts follow the game's ranges per tier
 * (OSRS Wiki, Treasure Trails); step types and times are invented estimates.
 */

export type StepType =
  | 'Anagram'
  | 'Challenge scroll'
  | 'Cipher'
  | 'Coordinate'
  | 'Cryptic clue'
  | 'Emote clue'
  | 'Hot Cold'
  | 'Light box'
  | 'Map clue'
  | 'Puzzle box';

export interface TrailStep {
  type: StepType;
  minutes: number;
}

export interface Trail {
  steps: TrailStep[];
  minutes: number;
}

export const TRAIL_STEPS: Record<Tier, [number, number]> = {
  beginner: [1, 3],
  easy: [2, 4],
  medium: [3, 5],
  hard: [4, 6],
  elite: [5, 7],
  master: [6, 8],
};

const STEP_TYPES: Record<Tier, StepType[]> = {
  beginner: ['Anagram', 'Cryptic clue', 'Emote clue', 'Hot Cold', 'Map clue'],
  easy: ['Cryptic clue', 'Emote clue', 'Map clue'],
  medium: ['Anagram', 'Challenge scroll', 'Cipher', 'Coordinate', 'Cryptic clue', 'Emote clue', 'Map clue'],
  hard: ['Anagram', 'Challenge scroll', 'Cipher', 'Coordinate', 'Cryptic clue', 'Emote clue', 'Map clue', 'Puzzle box'],
  elite: ['Anagram', 'Challenge scroll', 'Coordinate', 'Cryptic clue', 'Emote clue', 'Map clue', 'Puzzle box'],
  master: ['Anagram', 'Coordinate', 'Cryptic clue', 'Emote clue', 'Hot Cold', 'Light box', 'Puzzle box'],
};

/** Rough minutes per step type, before the tier's travel multiplier. */
const STEP_MINUTES: Record<StepType, [number, number]> = {
  Anagram: [1, 3],
  'Challenge scroll': [1, 3],
  Cipher: [1, 3],
  Coordinate: [2, 5],
  'Cryptic clue': [1, 4],
  'Emote clue': [2, 5],
  'Hot Cold': [3, 7],
  'Light box': [2, 4],
  'Map clue': [1, 4],
  'Puzzle box': [2, 5],
};

/** Higher tiers mean longer trips, more gear swaps and nastier wizards. */
const TIER_MULTIPLIER: Record<Tier, number> = {
  beginner: 0.8,
  easy: 1,
  medium: 1.2,
  hard: 1.4,
  elite: 1.6,
  master: 1.8,
};

function randInt(min: number, max: number, rng: Rng): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function generateTrail(tier: Tier, rng: Rng = Math.random): Trail {
  const [min, max] = TRAIL_STEPS[tier];
  const count = randInt(min, max, rng);
  const types = STEP_TYPES[tier];
  const steps: TrailStep[] = [];
  for (let i = 0; i < count; i++) {
    const type = types[Math.floor(rng() * types.length)];
    const [lo, hi] = STEP_MINUTES[type];
    const minutes = Math.max(1, Math.round((lo + rng() * (hi - lo)) * TIER_MULTIPLIER[tier]));
    steps.push({ type, minutes });
  }
  return { steps, minutes: steps.reduce((s, st) => s + st.minutes, 0) };
}

/** "45 min", "1h 05m", "3d 4h" */
export function formatDuration(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${String(m % 60).padStart(2, '0')}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}
