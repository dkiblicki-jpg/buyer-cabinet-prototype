import type { ReactNode } from 'react';
import {
  formatKopecks,
  pluralizeRu,
  type ScenarioView,
} from '../domain/order';
import { MatchedItemCard, PendingItemCard } from './ItemCard';
import { Icon } from './Icon';

interface ItemsSectionProps {
  view: ScenarioView;
}

function buildTotalNote(view: ScenarioView): ReactNode {
  const { matchedCount, pendingCount, pendingItems, totalCount, totalKopecks } = view;

  if (matchedCount === 0) {
    return (
      <>
        Пока ни одна позиция не оценена — итог не рассчитан. Он появится, когда
        мы подберём товары.
      </>
    );
  }

  if (pendingCount > 0) {
    const pendingIds = pendingItems.map((item) => item.id).join(', ');
    const pendingSubject =
      pendingCount === 1 ? `Позиция ${pendingIds}` : `Позиции ${pendingIds}`;
    const pendingPredicate =
      pendingCount === 1
        ? 'пока не оценена и не входит'
        : 'пока не оценены и не входят';
    const afterMatching =
      pendingCount === 1 ? 'после её подбора' : 'после их подбора';

    return (
      <>
        В сумму <strong>{formatKopecks(totalKopecks)}</strong> включены только
        подобранные позиции — {matchedCount} из {totalCount}. {pendingSubject}{' '}
        {pendingPredicate} в предварительный счёт — {afterMatching} итог и счёт
        будут пересчитаны.
      </>
    );
  }

  return (
    <>
      В итог включены все {totalCount}{' '}
      {pluralizeRu(totalCount, 'позиция', 'позиции', 'позиций')}. Цены и сроки
      зафиксированы в предложении.
    </>
  );
}

export function ItemsSection({ view }: ItemsSectionProps) {
  const {
    scenario,
    matchedItems,
    pendingItems,
    matchedCount,
    pendingCount,
    totalCount,
  } = view;
  const isReceived = scenario === 'received';
  const noteTone =
    matchedCount === 0 ? 'neutral' : pendingCount > 0 ? 'attention' : 'calm';

  return (
    <section className="items-section" aria-labelledby="items-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Состав заявки</p>
          <h2 id="items-title" className="section-heading__title">
            Товарные позиции
          </h2>
          <p className="section-heading__subtitle">
            Слева — формулировка из вашей заявки, справа — что именно предлагает
            поставщик.
          </p>
        </div>

        <div className="items-counter">
          <span className="items-counter__value">
            {matchedCount}
            <span> / {totalCount}</span>
          </span>
          <span className="items-counter__caption">подобрано</span>
        </div>
      </div>

      {matchedItems.length > 0 && (
        <div className="items-group">
          <div className="items-group__head">
            <h3 className="items-group__title">Подобранные позиции</h3>
            <span className="items-group__count">{matchedCount}</span>
          </div>
          <ul className="item-list" aria-label="Подобранные позиции">
            {matchedItems.map((item) => (
              <MatchedItemCard key={item.id} item={item} />
            ))}
          </ul>
        </div>
      )}

      {pendingItems.length > 0 && (
        <div className={`items-group${matchedItems.length > 0 ? ' items-group--pending' : ''}`}>
          <div className="items-group__head items-group__head--pending">
            <div>
              <h3 className="items-group__title">
                {isReceived ? 'Ожидают подбора' : 'Ещё подбираем'}
              </h3>
              <p className="items-group__description">
                {isReceived
                  ? 'Пока ни одна позиция не оценена: подбор начнётся после проверки состава заявки.'
                  : pendingCount === 1
                    ? 'Одна позиция осталась в подборе. Она не входит в итог и счёт, пока мы не добавим предложение.'
                    : `${pendingCount} ${pluralizeRu(pendingCount, 'позиция', 'позиции', 'позиций')} остались в подборе. Они не входят в итог и счёт, пока мы не добавим предложения.`}
              </p>
            </div>
            <span className="items-group__count items-group__count--pending">
              {pendingCount}
            </span>
          </div>

          <ul className="item-list" aria-label="Позиции, ожидающие подбора">
            {pendingItems.map((item) => (
              <PendingItemCard
                key={item.id}
                item={item}
                badgeLabel={isReceived ? 'Ещё не подобрано' : 'Ожидает подбора'}
                placeholderTitle={
                  isReceived ? 'Подбор ещё не начат' : 'Подбираем у поставщиков'
                }
                placeholderNote={
                  isReceived
                    ? 'Начнём подбор после проверки состава заявки.'
                    : 'Покажем цену и срок, когда получим подтверждение.'
                }
              />
            ))}
          </ul>
        </div>
      )}

      <div className={`items-note items-note--${noteTone}`}>
        <Icon name="info" size={18} />
        <p>{buildTotalNote(view)}</p>
      </div>
    </section>
  );
}
