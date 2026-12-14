import { itemInfo } from './data';

const LATEST_URL = 'https://prices.runescape.wiki/api/v1/osrs/latest';
const CACHE_KEY = 'osrs-clue-prices-v1';
const CACHE_MS = 10 * 60 * 1000;
const COINS_ID = 995;

export type PriceTable = Record<string, number>;

interface LatestResponse {
  data: Record<string, { high: number | null; low: number | null }>;
}

/** Mid-point of the latest instant buy and sell prices, or whichever exists. */
export function midPrice(q: { high: number | null; low: number | null } | undefined): number | null {
  if (!q) return null;
  const vals = [q.high, q.low].filter((v): v is number => typeof v === 'number' && v > 0);
  if (!vals.length) return null;
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

export function toPriceTable(resp: LatestResponse): PriceTable {
  const out: PriceTable = {};
  for (const [id, q] of Object.entries(resp.data)) {
    const p = midPrice(q);
    if (p !== null) out[id] = p;
  }
  return out;
}

/**
 * Live Grand Exchange prices from the OSRS Wiki's real-time prices API,
 * cached in sessionStorage for ten minutes.
 */
export async function fetchPrices(fetchImpl: typeof fetch = fetch): Promise<PriceTable> {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null') as { at: number; prices: PriceTable } | null;
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.prices;
  } catch {
    // ignore a broken cache
  }
  const res = await fetchImpl(LATEST_URL);
  if (!res.ok) throw new Error(`Price request failed: ${res.status}`);
  const prices = toPriceTable((await res.json()) as LatestResponse);
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), prices }));
  } catch {
    // storage full or disabled: fine, just don't cache
  }
  return prices;
}

/**
 * Value of one of this item. Coins are worth 1 each.
 * Returns null for untradeable items or when no price is known.
 */
export function unitPrice(name: string, prices: PriceTable | null): number | null {
  const { id } = itemInfo(name);
  if (id === COINS_ID) return 1;
  if (id === null || !prices) return null;
  return prices[String(id)] ?? null;
}

export function isTradeable(name: string): boolean {
  return itemInfo(name).id !== null;
}

export function formatGp(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 100_000_000 ? 0 : n >= 10_000_000 ? 1 : 2)}M`;
  if (n >= 100_000) return `${Math.round(n / 1000)}K`;
  return n.toLocaleString('en-US');
}
