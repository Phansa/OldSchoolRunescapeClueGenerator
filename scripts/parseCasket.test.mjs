import { describe, expect, it } from 'vitest';
import { DOMParser } from 'linkedom';
import { parseCasketHtml, parseFraction, parseQuantity, parseRolls } from './lib/parseCasket.mjs';
import { buildData, formatJson } from './lib/buildData.mjs';

const row = (name, qty, frac) =>
  `<tr><td class="inventory-image"><img src="/images/${name.replace(/ /g, '_')}.png?abc"></td>` +
  `<td class="item-col"><a href="/w/x" title="${name}">${name}</a></td><td>${qty}</td>` +
  `<td><span data-drop-fraction="${frac}">${frac}</span></td><td class="ge-column">1</td></tr>`;
const table = (rows) => `<table class="wikitable item-drops"><tbody><tr><th>Item</th></tr>${rows.join('')}</tbody></table>`;

const html = `
<div class="mw-heading mw-heading2"><h2>Rewards<span>[edit | edit source]</span></h2></div>
<h3>Hard clue uniques</h3>${table([row('Rune platebody (g)', '1', '1/1,625')])}
<h3>Mega-rare table - Hard clues</h3>${table([row('3rd Age platebody', '1', '1/211,250')])}
<h3>Runes</h3>${table([row('Law rune', '30–50', '1/27.1')])}
<h3>Mimic rewards</h3>${table([row('Ring of 3rd Age', '1', '6/250')])}
<h3>Shared treasure trail items</h3>${table([row('Coins', '10,000–15,000', '7/340')])}
<h3>Tertiary</h3>${table([row('Clue scroll (master)', '1', '1/15'), row('Minor hard scroll case', '1', 'Always')])}
<h2>Rewards on Entrana</h2>
<h3>Runes</h3>${table([row('Air rune', '5', '1/2')])}`;

describe('parseCasket helpers', () => {
  it('parses fractions', () => {
    expect(parseFraction('11/3,960')).toEqual([11, 3960]);
    expect(parseFraction('1/27.1')).toEqual([1, 27.1]);
    expect(parseFraction('Always')).toBeNull();
  });
  it('parses quantities', () => {
    expect(parseQuantity('30–50')).toEqual({ min: 30, max: 50, noted: false });
    expect(parseQuantity('15 (noted)')).toEqual({ min: 15, max: 15, noted: true });
    expect(parseQuantity('120–600[d 1]')).toEqual({ min: 120, max: 600, noted: false });
    expect(parseQuantity('10,000–15,000')).toEqual({ min: 10000, max: 15000, noted: false });
  });
  it('parses roll counts', () => {
    expect(parseRolls('Hard clues generate a minimum of 4 rewards and a maximum of 6, granting')).toEqual([4, 6]);
    expect(parseRolls('gives one, two or three reward rolls with equal probability')).toEqual([1, 3]);
  });
});

describe('parseCasketHtml', () => {
  const parsed = parseCasketHtml(html, DOMParser);
  it('sorts sections into tables and skips Mimic and Entrana', () => {
    expect(parsed.tables.unique.map((i) => i.name)).toEqual(['Rune platebody (g)']);
    expect(parsed.tables.megaRare.map((i) => i.name)).toEqual(['3rd Age platebody']);
    expect(parsed.tables.common.map((i) => i.name)).toEqual(['Law rune']);
    expect(parsed.tables.shared[0]).toMatchObject({ name: 'Coins', min: 10000, max: 15000, rate: [7, 340] });
    expect(parsed.tertiary.map((i) => i.name)).toEqual(['Clue scroll (master)', 'Minor hard scroll case']);
  });

  it('builds clues.json rows with GE ids', () => {
    const tiers = Object.fromEntries(
      ['beginner', 'easy', 'medium', 'hard', 'elite', 'master'].map((t) => [t, { ...parsed, rolls: [4, 6] }]),
    );
    const out = buildData(tiers, [{ id: 10348, name: '3rd age platebody' }, { id: 563, name: 'Law rune' }]);
    expect(out.items['3rd Age platebody']).toEqual([10348]);
    expect(out.items['Clue scroll (master)']).toEqual([null]);
    expect(out.tiers.hard.tertiary).toEqual([['Clue scroll (master)', 1, 1, 0, 1, 15]]);
    expect(formatJson({ a: [1, 2] })).toBe('{\n  "a": [1, 2]\n}\n');
  });
});
