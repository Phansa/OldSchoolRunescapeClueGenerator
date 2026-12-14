#!/usr/bin/env node
// Regenerates src/data/clues.json from the OSRS Wiki.
// Prices are not stored: the app fetches live GE prices in the browser.
// Usage: npm run update-data
import { writeFile } from 'node:fs/promises';
import { DOMParser } from 'linkedom';
import { parseCasketHtml, parseRolls } from './lib/parseCasket.mjs';
import { buildData, formatJson, TIERS } from './lib/buildData.mjs';

const UA = 'osrs-clue-generator data updater (github.com/Phansa/OldSchoolRunescapeClueGenerator)';
const WIKI = 'https://oldschool.runescape.wiki/api.php';
const PRICES = 'https://prices.runescape.wiki/api/v1/osrs';

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

async function fetchTier(tier) {
  const page = encodeURIComponent(`Reward casket (${tier})`);
  const base = `${WIKI}?action=parse&format=json&formatversion=2&page=${page}`;
  const [html, wikitext] = await Promise.all([
    getJson(`${base}&prop=text`).then((r) => r.parse.text),
    getJson(`${base}&prop=wikitext`).then((r) => r.parse.wikitext),
  ]);
  return { ...parseCasketHtml(html, DOMParser), rolls: parseRolls(wikitext) };
}

const parsed = {};
for (const tier of TIERS) {
  parsed[tier] = await fetchTier(tier);
  const n = Object.values(parsed[tier].tables).reduce((a, t) => a + t.length, 0);
  console.log(`${tier}: ${n} rewards, rolls ${parsed[tier].rolls}`);
}
const mapping = await getJson(`${PRICES}/mapping`);
const clues = buildData(parsed, mapping);

const missing = Object.entries(clues.items).filter(([, [id]]) => id == null).map(([n]) => n);
console.log(`items: ${Object.keys(clues.items).length}, without a GE id (untradeable): ${missing.length}`);

await writeFile(new URL('../src/data/clues.json', import.meta.url), formatJson(clues));
console.log('wrote src/data/clues.json');
