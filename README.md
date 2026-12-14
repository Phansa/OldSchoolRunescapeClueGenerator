# OSRS Clue Generator

Simulates opening Old School RuneScape clue scroll reward caskets, for every tier from Beginner to Master, and shows what the loot is worth on the Grand Exchange.

Live site: https://phansa.github.io/OldSchoolRunescapeClueGenerator/

## Features

- All six tiers, with the current reward tables, drop rates, quantities and roll counts from the OSRS Wiki.
- Each roll is a weighted draw across the tier's unique, mega-rare, common and shared tables, so rare items drop at their real rates. Master clue scrolls and the Bloodhound pet are rolled once per casket.
- Live item values from the OSRS Wiki real-time prices API (mid-point of the latest buy and sell prices), with a total for the casket. Untradeable items are marked and left out of the total.
- Open 1, 10 or 100 caskets at once.
- A collection log per tier, saved in your browser.
- A made-up estimate of each clue's trail: step count from the tier's real range (Beginner 1–3 up to Master 6–8), with invented step types and times, plus totals when opening many.

## Development

Requires Node 22.

```sh
npm install
npm run dev          # local dev server
npm test             # unit tests (Vitest)
npm run lint         # ESLint
npm run build        # type-check and production build into dist/
```

## Reward data

`src/data/clues.json` is generated from the OSRS Wiki's [Reward casket](https://oldschool.runescape.wiki/w/Reward_casket) pages by `npm run update-data` (`scripts/update-data.mjs`). It reads the rendered drop tables through the wiki's MediaWiki API and maps item names to Grand Exchange ids with the prices API's `/mapping` endpoint.

- Each tier lists its roll count, its per-roll tables (`unique`, `megaRare`, `common`, `shared`) and per-casket `tertiary` rewards.
- Rows are `[name, minQty, maxQty, noted, rateNumerator, rateDenominator]`, using the wiki's per-roll rarities.
- `items` maps each item to its GE id (null if untradeable) and, where it differs from the default, its wiki image file.

A scheduled GitHub Action (`.github/workflows/update-data.yml`) re-runs the script every Monday and opens a pull request if anything changed. Mimic rewards, the Entrana variant tables and milestone rewards (scroll cases and similar) are not simulated.

## Deployment

Pushing to `master` runs `.github/workflows/deploy.yml`, which builds the site and deploys `dist/` with GitHub Pages Actions. The repository's Pages source must be set to "GitHub Actions" (Settings → Pages).

## Credits

Drop rates, item names and images come from the [OSRS Wiki](https://oldschool.runescape.wiki/) (CC BY-NC-SA 3.0); prices from the [OSRS Wiki real-time prices API](https://prices.runescape.wiki/). Old School RuneScape is a trademark of Jagex Ltd; this project is not affiliated with Jagex.
