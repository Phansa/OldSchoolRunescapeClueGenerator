import { useEffect, useMemo, useState } from 'react';
import { CollectionLog } from './components/CollectionLog';
import { ItemCard } from './components/ItemCard';
import { TIERS, TIER_DATA, TIER_LABELS, type Tier } from './lib/data';
import { fetchPrices, formatGp, unitPrice, type PriceTable } from './lib/prices';
import { openCasket, stackRewards, type Casket, type Reward } from './lib/roll';
import { formatDuration, generateTrail, type Trail } from './lib/trail';
import { emptyStats, loadStats, recordCaskets, saveStats, type Stats } from './lib/stats';

const BATCHES = [1, 10, 100] as const;

interface Opening {
  tier: Tier;
  count: number;
  rewards: Reward[];
  trails: Trail[];
}

function casketValue(c: { rewards: Reward[] }, prices: PriceTable | null): number {
  return c.rewards.reduce((sum, r) => sum + (unitPrice(r.name, prices) ?? 0) * r.quantity, 0);
}

export default function App() {
  const [tier, setTier] = useState<Tier>('hard');
  const [opening, setOpening] = useState<Opening | null>(null);
  const [prices, setPrices] = useState<PriceTable | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats>(() => loadStats());

  useEffect(() => {
    let cancelled = false;
    fetchPrices()
      .then((p) => !cancelled && setPrices(p))
      .catch((e: unknown) => !cancelled && setPriceError(e instanceof Error ? e.message : String(e)));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => saveStats(stats), [stats]);

  function open(count: number) {
    const caskets: Casket[] = Array.from({ length: count }, () => openCasket(tier));
    const trails = caskets.map(() => generateTrail(tier));
    setOpening({ tier, count, rewards: stackRewards(caskets.flatMap((c) => c.rewards)), trails });
    setStats((s) =>
      recordCaskets(
        s,
        caskets,
        (c) => casketValue(c, prices),
        (_, i) => trails[i].minutes,
      ),
    );
  }

  const sorted = useMemo(() => {
    if (!opening) return [];
    return [...opening.rewards].sort(
      (a, b) => (unitPrice(b.name, prices) ?? 0) * b.quantity - (unitPrice(a.name, prices) ?? 0) * a.quantity,
    );
  }, [opening, prices]);

  const total = opening ? casketValue(opening, prices) : 0;
  const untradeable = sorted.filter((r) => unitPrice(r.name, prices) === null).length;
  const pricesLoading = !prices && !priceError;
  const [minRolls, maxRolls] = TIER_DATA[tier].rolls;

  return (
    <div className="app">
      <header className="header">
        <h1>OSRS Clue Generator</h1>
        <p>Open a reward casket and see what it's worth on the Grand Exchange.</p>
      </header>

      <nav className="tiers" aria-label="Clue tier">
        {TIERS.map((t) => (
          <button
            key={t}
            type="button"
            className={`tier tier--${t}${t === tier ? ' tier--active' : ''}`}
            aria-pressed={t === tier}
            onClick={() => setTier(t)}
          >
            {TIER_LABELS[t]}
          </button>
        ))}
      </nav>

      <section className="panel open">
        <p className="open__hint">
          {TIER_LABELS[tier]} caskets give {minRolls}–{maxRolls} rewards.
        </p>
        <div className="open__buttons">
          {BATCHES.map((n) => (
            <button key={n} type="button" className="primary" onClick={() => open(n)}>
              {n === 1 ? `Open ${TIER_LABELS[tier].toLowerCase()} casket` : `Open ${n}`}
            </button>
          ))}
        </div>
      </section>

      {opening && (
        <section className="panel loot" aria-live="polite">
          <div className="loot__total">
            <span className="loot__label">
              {opening.count === 1
                ? `${TIER_LABELS[opening.tier]} casket`
                : `${opening.count} ${TIER_LABELS[opening.tier].toLowerCase()} caskets`}
            </span>
            <span className="loot__value" title={`${total.toLocaleString('en-US')} gp`}>
              {pricesLoading ? 'Loading prices…' : `${formatGp(total)} gp`}
            </span>
            {opening.count > 1 && !pricesLoading && (
              <span className="loot__avg">{formatGp(Math.round(total / opening.count))} gp per casket</span>
            )}
          </div>
          <TrailSummary trails={opening.trails} />
          {priceError && <p className="notice">Live prices are unavailable right now ({priceError}), so values can't be shown.</p>}
          {untradeable > 0 && prices && (
            <p className="notice">
              {untradeable === 1 ? '1 item has' : `${untradeable} items have`} no Grand Exchange price and{' '}
              {untradeable === 1 ? 'is' : 'are'} not counted in the total.
            </p>
          )}
          <ul className="loot__grid">
            {sorted.map((r) => (
              <ItemCard key={r.name} reward={r} prices={prices} pricesLoading={pricesLoading} />
            ))}
          </ul>
        </section>
      )}

      <CollectionLog tier={tier} stats={stats[tier]} onReset={() => setStats((s) => ({ ...s, [tier]: emptyStats()[tier] }))} />

      <footer className="footer">
        Drop rates and item images from the{' '}
        <a href="https://oldschool.runescape.wiki/w/Reward_casket" target="_blank" rel="noreferrer">
          OSRS Wiki
        </a>{' '}
        (CC BY-NC-SA 3.0). Prices from the{' '}
        <a href="https://prices.runescape.wiki" target="_blank" rel="noreferrer">
          OSRS Wiki real-time prices API
        </a>
        . Not affiliated with Jagex.
      </footer>
    </div>
  );
}

function TrailSummary({ trails }: { trails: Trail[] }) {
  const minutes = trails.reduce((s, t) => s + t.minutes, 0);
  const steps = trails.reduce((s, t) => s + t.steps.length, 0);
  if (trails.length === 1) {
    const [trail] = trails;
    return (
      <div className="trail">
        <p className="trail__summary">
          Trail: {trail.steps.length} {trail.steps.length === 1 ? 'step' : 'steps'} · ~{formatDuration(minutes)}{' '}
          <span className="trail__note">(estimate)</span>
        </p>
        <ol className="trail__steps">
          {trail.steps.map((s, i) => (
            <li key={i} className="trail__step">
              {s.type} <span className="trail__time">{formatDuration(s.minutes)}</span>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  return (
    <p className="trail__summary trail">
      Trails: {steps.toLocaleString('en-US')} steps · ~{formatDuration(minutes)} total · ~
      {formatDuration(minutes / trails.length)} per clue <span className="trail__note">(estimate)</span>
    </p>
  );
}
