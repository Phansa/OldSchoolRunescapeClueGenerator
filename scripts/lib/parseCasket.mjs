// Parses an OSRS Wiki "Reward casket (<tier>)" page (the HTML from
// api.php?action=parse&prop=text) into plain reward tables.
// Plain JavaScript with no imports so it runs in Node (with linkedom's
// DOMParser) and in a browser console alike.

const SKIP_SECTIONS = /mimic|milestone/i;

/** "11/3,960" -> [11, 3960]; "1/27.1" -> [1, 27.1]; anything else -> null */
export function parseFraction(text) {
  if (!text) return null;
  const m = String(text)
    .replace(/,/g, '')
    .match(/^\s*([\d.]+)\s*\/\s*([\d.]+)\s*$/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2])];
}

/** "30–50", "15 (noted)", "120–600[d 1]", "1" -> { min, max, noted } */
export function parseQuantity(text) {
  const clean = String(text || '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/,/g, '');
  const noted = /noted/i.test(clean);
  const nums = clean.match(/\d+/g) || ['1'];
  const min = Number(nums[0]);
  const max = Number(nums.length > 1 ? nums[1] : nums[0]);
  return { min, max, noted };
}

export function sectionKind(title) {
  if (/tertiary/i.test(title)) return 'tertiary';
  if (/mega.?rare/i.test(title)) return 'megaRare';
  if (/uniques/i.test(title)) return 'unique';
  if (/shared/i.test(title)) return 'shared';
  return 'common';
}

function headingText(el) {
  return el.textContent.replace(/\[\s*edit[\s\S]*$/i, '').trim();
}

/** Image file name from a src like "/images/Willow_comp_bow.png?1257a". */
function imageFile(img) {
  const src = img && img.getAttribute('src');
  if (!src) return null;
  const file = src.split('?')[0].split('/').pop();
  return decodeURIComponent(file);
}

/**
 * @returns {{ tables: Record<string, object[]>, tertiary: object[] }}
 * Each item: { name, page, image, min, max, noted, rate: [num, den] }
 */
export function parseCasketHtml(html, DOMParserImpl) {
  const doc = new DOMParserImpl().parseFromString(
    `<!DOCTYPE html><html><body>${html}</body></html>`,
    'text/html',
  );
  const tables = { unique: [], megaRare: [], common: [], shared: [] };
  const tertiary = [];
  let h2 = '';
  let h3 = '';
  for (const el of doc.querySelectorAll('h2, h3, h4, table.item-drops')) {
    const tag = el.tagName.toUpperCase();
    if (tag === 'H2') {
      h2 = headingText(el);
      h3 = '';
      continue;
    }
    if (tag === 'H3' || tag === 'H4') {
      h3 = headingText(el);
      continue;
    }
    // Only the main "Rewards" section; "Rewards on Entrana" is a variant.
    if (h2 !== 'Rewards' || SKIP_SECTIONS.test(h3)) continue;
    const kind = sectionKind(h3);
    for (const tr of el.querySelectorAll('tbody tr')) {
      const td = tr.querySelectorAll('td');
      if (td.length < 4) continue;
      const link = td[1].querySelector('a');
      const name = td[1].textContent.trim();
      const span = td[3].querySelector('[data-drop-fraction]');
      const rate = parseFraction(span && span.getAttribute('data-drop-fraction'));
      const qty = parseQuantity(td[2].textContent);
      const item = {
        name,
        page: link ? link.getAttribute('title') : name,
        image: imageFile(td[0].querySelector('img')),
        min: qty.min,
        max: qty.max,
        noted: qty.noted,
        rate,
      };
      if (kind === 'tertiary') tertiary.push(item);
      else if (rate) tables[kind].push(item);
    }
  }
  return { tables, tertiary };
}

/** Rolls per casket from the page's wikitext. */
export function parseRolls(wikitext) {
  const m = wikitext.match(/minimum of (\d+) rewards? and a maximum of (\d+)/i);
  if (m) return [Number(m[1]), Number(m[2])];
  if (/one, two or three reward rolls/i.test(wikitext)) return [1, 3];
  return null;
}
