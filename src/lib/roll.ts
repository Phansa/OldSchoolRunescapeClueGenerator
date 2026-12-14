import { TIER_DATA, type RewardEntry, type TableKind, type Tier } from './data';

export type Rng = () => number;

export interface Reward {
  name: string;
  quantity: number;
  noted: boolean;
  table: TableKind;
  rate: string;
}

export interface Casket {
  tier: Tier;
  rewards: Reward[];
}

function randInt(min: number, max: number, rng: Rng): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Picks one entry with probability proportional to its chance. */
export function pickWeighted(entries: RewardEntry[], rng: Rng): RewardEntry {
  const total = entries.reduce((sum, e) => sum + e.chance, 0);
  let r = rng() * total;
  for (const e of entries) {
    r -= e.chance;
    if (r < 0) return e;
  }
  return entries[entries.length - 1];
}

function toReward(e: RewardEntry, rng: Rng): Reward {
  return { name: e.name, quantity: randInt(e.minQty, e.maxQty, rng), noted: e.noted, table: e.table, rate: e.rate };
}

/**
 * Opens one reward casket. Each roll draws from all of the tier's per-roll
 * tables at once, weighted by the wiki's per-roll rarities, so uniques,
 * mega-rares, commons and shared items come up at their real rates.
 * Tertiary rewards (master clue, Bloodhound) are rolled once per casket.
 */
export function openCasket(tier: Tier, rng: Rng = Math.random): Casket {
  const data = TIER_DATA[tier];
  const rolls = randInt(data.rolls[0], data.rolls[1], rng);
  const rewards: Reward[] = [];
  for (let i = 0; i < rolls; i++) rewards.push(toReward(pickWeighted(data.entries, rng), rng));
  for (const t of data.tertiary) {
    if (rng() < t.chance) rewards.push(toReward(t, rng));
  }
  return { tier, rewards };
}

/** Combines rewards of the same item into one stack, as the game does. */
export function stackRewards(rewards: Reward[]): Reward[] {
  const byName = new Map<string, Reward>();
  for (const r of rewards) {
    const existing = byName.get(r.name);
    if (existing) existing.quantity += r.quantity;
    else byName.set(r.name, { ...r });
  }
  return [...byName.values()];
}

/** A seeded generator (mulberry32) for reproducible tests. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RARE_TABLES: ReadonlySet<TableKind> = new Set(['unique', 'megaRare', 'tertiary']);
