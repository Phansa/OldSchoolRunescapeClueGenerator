// Turns parsed wiki pages plus the prices API item mapping into clues.json.
// Plain JavaScript with no imports so the same code runs in Node and in a
// browser console.

export const TIERS = ['beginner', 'easy', 'medium', 'hard', 'elite', 'master'];

const COINS_ID = 995;

function lookupId(item, byName) {
  const candidates = [
    item.name,
    item.page,
    item.name.replace(/\s*\([^)]*\)\s*$/, ''), // "Zombie head (Treasure Trails)"
    item.page && item.page.replace(/\s*\([^)]*\)\s*$/, ''),
  ];
  for (const c of candidates) {
    if (!c) continue;
    const id = byName.get(c.toLowerCase());
    if (id !== undefined) return id;
  }
  return null;
}

function defaultImage(name) {
  return `${name.replace(/ /g, '_')}.png`;
}

/**
 * @param parsed  { [tier]: { tables, tertiary, rolls } } from parseCasketHtml + parseRolls
 * @param mapping prices API /mapping response: [{ id, name, ... }]
 * @returns the contents of src/data/clues.json
 */
export function buildData(parsed, mapping) {
  const byName = new Map(mapping.map((m) => [m.name.toLowerCase(), m.id]));
  byName.set('coins', COINS_ID);
  const items = {};
  const tiers = {};
  const row = (it) => {
    if (!items[it.name]) {
      const id = lookupId(it, byName);
      const image = it.image && it.image !== defaultImage(it.name) ? it.image : 0;
      items[it.name] = image ? [id, image] : [id];
    }
    return [it.name, it.min, it.max, it.noted ? 1 : 0, it.rate[0], it.rate[1]];
  };
  for (const tier of TIERS) {
    const p = parsed[tier];
    if (!p) throw new Error(`missing tier ${tier}`);
    if (!p.rolls) throw new Error(`could not read roll count for ${tier}`);
    const tables = {};
    for (const [kind, list] of Object.entries(p.tables)) {
      if (list.length) tables[kind] = list.map(row);
    }
    tiers[tier] = {
      rolls: p.rolls,
      tables,
      tertiary: p.tertiary.filter((t) => t.rate).map(row),
    };
  }
  const sortedItems = Object.fromEntries(Object.entries(items).sort(([a], [b]) => a.localeCompare(b)));
  return {
    source: 'https://oldschool.runescape.wiki/w/Reward_casket — CC BY-NC-SA 3.0',
    rowFormat: ['name', 'minQty', 'maxQty', 'noted', 'rateNumerator', 'rateDenominator'],
    itemFormat: ['geItemId', 'wikiImageFileIfNotDefault'],
    tiers,
    items: sortedItems,
  };
}

/** Stable, diff-friendly JSON: arrays of plain values stay on one line. */
export function formatJson(value) {
  return (
    JSON.stringify(value, null, 2).replace(/\[\s*([^[\]{}]*?)\s*\]/g, (_, inner) =>
      `[${inner.split(/,\s*\n\s*/).join(', ')}]`,
    ) + '\n'
  );
}
