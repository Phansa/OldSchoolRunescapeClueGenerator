import raw from '../data/clues.json';

export const TIERS = ['beginner', 'easy', 'medium', 'hard', 'elite', 'master'] as const;
export type Tier = (typeof TIERS)[number];

/** Which reward table an item came from. Tertiary rolls happen once per casket. */
export type TableKind = 'unique' | 'megaRare' | 'common' | 'shared' | 'tertiary';

export interface RewardEntry {
  name: string;
  minQty: number;
  maxQty: number;
  noted: boolean;
  /** Chance per roll (or per casket for tertiary), as a probability 0..1. */
  chance: number;
  /** The wiki's fraction, e.g. "11/3960", for display. */
  rate: string;
  table: TableKind;
}

export interface TierData {
  rolls: [number, number];
  /** Every per-roll entry across the unique, mega-rare, common and shared tables. */
  entries: RewardEntry[];
  tertiary: RewardEntry[];
}

export interface ItemInfo {
  /** Grand Exchange item id, or null for untradeable items. */
  id: number | null;
  image: string;
}

type Row = [string, number, number, number, number, number];
interface RawTier {
  rolls: number[];
  tables: Partial<Record<Exclude<TableKind, 'tertiary'>, Row[]>>;
  tertiary: Row[];
}
interface RawData {
  tiers: Record<Tier, RawTier>;
  items: Record<string, [number | null] | [number | null, string]>;
}

const data = raw as unknown as RawData;

function toEntry(row: Row, table: TableKind): RewardEntry {
  const [name, minQty, maxQty, noted, num, den] = row;
  return { name, minQty, maxQty, noted: noted === 1, chance: num / den, rate: `${num}/${den}`, table };
}

export const TIER_DATA: Record<Tier, TierData> = Object.fromEntries(
  TIERS.map((tier) => {
    const t = data.tiers[tier];
    const entries = Object.entries(t.tables).flatMap(([kind, rows]) =>
      (rows ?? []).map((r) => toEntry(r, kind as TableKind)),
    );
    return [
      tier,
      {
        rolls: [t.rolls[0], t.rolls[1]],
        entries,
        tertiary: t.tertiary.map((r) => toEntry(r, 'tertiary')),
      },
    ];
  }),
) as Record<Tier, TierData>;

export function itemInfo(name: string): ItemInfo {
  const info = data.items[name];
  const id = info ? info[0] : null;
  const image = (info && info[1]) || `${name.replace(/ /g, '_')}.png`;
  return { id, image };
}

export function itemImageUrl(name: string): string {
  return `https://oldschool.runescape.wiki/images/${encodeURIComponent(itemInfo(name).image)}`;
}

export function itemWikiUrl(name: string): string {
  return `https://oldschool.runescape.wiki/w/${encodeURIComponent(name.replace(/ /g, '_'))}`;
}

export const TIER_LABELS: Record<Tier, string> = {
  beginner: 'Beginner',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  elite: 'Elite',
  master: 'Master',
};
