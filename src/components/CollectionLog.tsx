import { TIER_DATA, TIER_LABELS, itemImageUrl, type Tier } from '../lib/data';
import { formatGp } from '../lib/prices';
import { formatDuration } from '../lib/trail';
import type { TierStats } from '../lib/stats';

interface Props {
  tier: Tier;
  stats: TierStats;
  onReset: () => void;
}

export function CollectionLog({ tier, stats, onReset }: Props) {
  const uniques = [...new Set(TIER_DATA[tier].entries.filter((e) => e.table === 'unique' || e.table === 'megaRare').map((e) => e.name))];
  const got = uniques.filter((n) => stats.log[n]);
  const avg = stats.opened ? Math.round(stats.totalValue / stats.opened) : 0;
  return (
    <section className="panel log">
      <div className="log__header">
        <h2>{TIER_LABELS[tier]} collection log</h2>
        <button type="button" className="link-button" onClick={onReset}>
          Reset
        </button>
      </div>
      <p className="log__summary">
        {stats.opened.toLocaleString('en-US')} {stats.opened === 1 ? 'casket' : 'caskets'} opened · {got.length}/{uniques.length} uniques
        {stats.opened > 0 && <> · average {formatGp(avg)} gp</>}
        {stats.totalMinutes > 0 && <> · ~{formatDuration(stats.totalMinutes)} on trails</>}
      </p>
      <ul className="log__grid">
        {uniques.map((name) => (
          <li key={name} className={stats.log[name] ? 'log__slot log__slot--got' : 'log__slot'} title={name}>
            <img src={itemImageUrl(name)} alt={name} loading="lazy" />
            {stats.log[name] > 1 && <span className="item__qty">{stats.log[name]}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
