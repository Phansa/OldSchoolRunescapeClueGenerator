import { itemImageUrl, itemWikiUrl } from '../lib/data';
import { formatGp, isTradeable, unitPrice, type PriceTable } from '../lib/prices';
import type { Reward } from '../lib/roll';

const TABLE_LABEL: Record<Reward['table'], string | null> = {
  unique: 'Unique',
  megaRare: 'Mega-rare',
  tertiary: 'Bonus',
  common: null,
  shared: null,
};

interface Props {
  reward: Reward;
  prices: PriceTable | null;
  pricesLoading: boolean;
}

export function ItemCard({ reward, prices, pricesLoading }: Props) {
  const each = unitPrice(reward.name, prices);
  const tradeable = isTradeable(reward.name);
  const label = TABLE_LABEL[reward.table];
  let value: string;
  if (!tradeable) value = 'Untradeable';
  else if (each === null) value = pricesLoading ? '…' : 'No price';
  else value = `${formatGp(each * reward.quantity)} gp`;

  return (
    <li className={`item item--${reward.table}`}>
      <a className="item__icon" href={itemWikiUrl(reward.name)} target="_blank" rel="noreferrer">
        <img src={itemImageUrl(reward.name)} alt={reward.name} loading="lazy" />
        {reward.quantity > 1 && <span className="item__qty">{formatGp(reward.quantity)}</span>}
      </a>
      <div className="item__body">
        <div className="item__name">
          {reward.name}
          {reward.noted && <span className="item__noted"> (noted)</span>}
        </div>
        {label && <span className={`badge badge--${reward.table}`}>{label}</span>}
        <div
          className="item__value"
          title={each !== null ? `${each.toLocaleString('en-US')} gp each × ${reward.quantity.toLocaleString('en-US')}` : undefined}
        >
          {value}
        </div>
      </div>
    </li>
  );
}
