import { TIERS, type Tier } from './data';
import { RARE_TABLES, type Casket } from './roll';

const KEY = 'osrs-clue-stats-v1';

export interface TierStats {
  opened: number;
  /** Sum of casket values at the prices current when each was opened. */
  totalValue: number;
  /** Made-up trail time across every casket opened, in minutes. */
  totalMinutes: number;
  /** Rare items (uniques, mega-rares, tertiary) by name: times obtained. */
  log: Record<string, number>;
}

export type Stats = Record<Tier, TierStats>;

export function emptyStats(): Stats {
  return Object.fromEntries(TIERS.map((t) => [t, { opened: 0, totalValue: 0, totalMinutes: 0, log: {} }])) as unknown as Stats;
}

export function loadStats(storage: Storage | undefined = globalThis.localStorage): Stats {
  const base = emptyStats();
  try {
    const saved = JSON.parse(storage?.getItem(KEY) ?? 'null') as Partial<Stats> | null;
    if (saved) for (const t of TIERS) if (saved[t]) base[t] = { ...base[t], ...saved[t] };
  } catch {
    // ignore corrupt saves
  }
  return base;
}

export function saveStats(stats: Stats, storage: Storage | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(KEY, JSON.stringify(stats));
  } catch {
    // storage unavailable
  }
}

export function recordCaskets(
  stats: Stats,
  caskets: Casket[],
  valueOf: (c: Casket) => number,
  minutesOf: (c: Casket, index: number) => number = () => 0,
): Stats {
  const next: Stats = { ...stats };
  caskets.forEach((c, i) => {
    const s = { ...next[c.tier], log: { ...next[c.tier].log } };
    s.opened += 1;
    s.totalValue += valueOf(c);
    s.totalMinutes += minutesOf(c, i);
    for (const r of c.rewards) if (RARE_TABLES.has(r.table)) s.log[r.name] = (s.log[r.name] ?? 0) + 1;
    next[c.tier] = s;
  });
  return next;
}
