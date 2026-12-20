import type { OrderItem } from '../api/types';
import { formatKopecks } from '../lib/format';
import { Icon } from './Icon';

function positionLabel(id: number): string {
  return `Позиция ${String(id).padStart(2, '0')}`;
}

interface MatchedItemCardProps {
  item: OrderItem;
}

/**
 * Подобранная позиция: намеренно показывает обе формулировки рядом,
 * чтобы покупатель видел, что именно он просил и что предложено.
 */
export function MatchedItemCard({ item }: MatchedItemCardProps) {
  const price =
    item.unitPriceKopecks === null
      ? 'Уточняется'
      : formatKopecks(item.unitPriceKopecks, 2);
  const total =
    item.lineTotalKopecks === null
      ? 'Уточняется'
      : formatKopecks(item.lineTotalKopecks, 2);

  return (
    <li>
      <article className="item-card">
        <header className="item-card__top">
          <h3 className="item-card__number">{positionLabel(item.id)}</h3>
          <span className="badge badge--success">
            <Icon name="check" size={13} />
            Подобрано
          </span>
        </header>

        <div className="item-card__mapping">
          <div className="item-card__side">
            <span className="item-card__label">Вы запросили</span>
            <p className="item-card__client">{item.clientName}</p>
          </div>

          <div className="item-card__arrow" aria-hidden="true">
            <Icon name="arrowRight" size={18} />
          </div>

          <div className="item-card__side">
            <span className="item-card__label item-card__label--offer">
              Предложение поставщика
            </span>
            <p className="item-card__supplier">
              {item.supplierName ?? 'Предложение уточняется'}
            </p>
            {item.supplierSku && (
              <span className="item-card__sku">Арт. {item.supplierSku}</span>
            )}
          </div>
        </div>

        <dl className="item-card__metrics">
          <div className="metric">
            <dt>Количество</dt>
            <dd>
              {item.quantity} {item.unit}
            </dd>
          </div>
          <div className="metric">
            <dt>Цена за ед.</dt>
            <dd>{price}</dd>
          </div>
          <div className="metric metric--total">
            <dt>Сумма</dt>
            <dd>{total}</dd>
          </div>
          <div className="metric metric--eta">
            <dt>Срок отгрузки</dt>
            <dd>
              <Icon name="clock" size={14} />
              <span>{item.shippingEta ?? 'Уточняется'}</span>
            </dd>
          </div>
        </dl>
      </article>
    </li>
  );
}

interface PendingItemCardProps {
  item: OrderItem;
  badgeLabel?: string;
  placeholderTitle?: string;
  placeholderNote?: string;
}

/**
 * Позиция без предложения. Нулевая цена здесь запрещена: вместо неё
 * честно показано «Уточняется», а в подписях — что позиция не входит
 * в итог и счёт.
 */
export function PendingItemCard({
  item,
  badgeLabel = 'Ожидает подбора',
  placeholderTitle = 'Подбираем у поставщиков',
  placeholderNote = 'Покажем цену и срок, когда получим подтверждение.',
}: PendingItemCardProps) {
  return (
    <li>
      <article className="item-card item-card--pending" id={`position-${item.id}`}>
        <header className="item-card__top">
          <h3 className="item-card__number">{positionLabel(item.id)}</h3>
          <span className="badge badge--warning">
            <Icon name="clock" size={13} />
            {badgeLabel}
          </span>
        </header>

        <div className="item-card__mapping">
          <div className="item-card__side">
            <span className="item-card__label">Вы запросили</span>
            <p className="item-card__client">{item.clientName}</p>
          </div>

          <div className="item-card__arrow item-card__arrow--pending" aria-hidden="true">
            <Icon name="clock" size={18} />
          </div>

          <div className="item-card__side">
            <span className="item-card__label item-card__label--offer">
              Предложение поставщика
            </span>
            <div className="item-card__placeholder">
              <p className="item-card__supplier">{placeholderTitle}</p>
              <p className="item-card__placeholder-note">{placeholderNote}</p>
            </div>
          </div>
        </div>

        <dl className="item-card__metrics">
          <div className="metric">
            <dt>Количество</dt>
            <dd>
              {item.quantity} {item.unit}
            </dd>
          </div>
          <div className="metric">
            <dt>Цена за ед.</dt>
            <dd className="pending-value">Уточняется</dd>
          </div>
          <div className="metric metric--total">
            <dt>Сумма</dt>
            <dd className="pending-value">Не рассчитана</dd>
          </div>
          <div className="metric metric--eta">
            <dt>Срок отгрузки</dt>
            <dd className="pending-value">Уточняется</dd>
          </div>
        </dl>

        <p className="item-card__pending-note">
          <Icon name="info" size={15} />
          <span>
            Позиция остаётся в заявке, но пока не входит в итог и счёт — мы
            добавим её после подбора.
          </span>
        </p>
      </article>
    </li>
  );
}
