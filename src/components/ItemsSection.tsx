import type { OrderView } from '../api/types';
import { filterOrderItems, normalizeSearch } from '../lib/format';
import { Icon } from './Icon';
import { MatchedItemCard, PendingItemCard } from './ItemCard';

interface ItemsSectionProps {
  view: OrderView;
  searchQuery: string;
  onClearSearch: () => void;
}

export function ItemsSection({
  view,
  searchQuery,
  onClearSearch,
}: ItemsSectionProps) {
  const { summary, scenario } = view;
  const isSearching = normalizeSearch(searchQuery).length > 0;
  const visibleItems = filterOrderItems(view.items, searchQuery);
  const matchedItems = visibleItems.filter((item) => item.status === 'matched');
  const pendingItems = visibleItems.filter((item) => item.status === 'pending');
  const isReceived = scenario === 'received';
  const noteTone = !summary.hasEvaluated
    ? 'neutral'
    : summary.hasPending
      ? 'attention'
      : 'calm';

  const pendingDescription = isReceived
    ? 'Пока ни одна позиция не оценена: подбор начнётся после проверки состава заявки.'
    : isSearching
      ? 'Позиции из результатов поиска, которые ещё ожидают предложения поставщика. Они не входят в итог и счёт.'
      : summary.pendingCount === 1
        ? 'Одна позиция осталась в подборе. Она не входит в итог и счёт, пока мы не добавим предложение.'
        : 'Позиции ожидают подбора. Они не входят в итог и счёт, пока мы не добавим предложения.';

  return (
    <section className="items-section" id="items" aria-labelledby="items-title">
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
            {summary.matchedCount}
            <span> / {summary.totalCount}</span>
          </span>
          <span className="items-counter__caption">подобрано</span>
        </div>
      </div>

      {isSearching && (
        <div className="search-result-bar" aria-live="polite">
          <span>
            По запросу «{searchQuery.trim()}» найдено {visibleItems.length} из{' '}
            {summary.totalCount} позиций
          </span>
          <button type="button" className="text-button" onClick={onClearSearch}>
            Сбросить
          </button>
        </div>
      )}

      {visibleItems.length === 0 ? (
        <div className="search-empty">
          <span className="search-empty__icon" aria-hidden="true">
            <Icon name="search" size={24} />
          </span>
          <h3 className="search-empty__title">Ничего не найдено</h3>
          <p className="search-empty__text">
            Проверьте запрос или сбросьте фильтр. Статус и итог заявки при этом
            не меняются.
          </p>
          <button
            type="button"
            className="button button--secondary"
            onClick={onClearSearch}
          >
            Сбросить поиск
          </button>
        </div>
      ) : (
        <>
          {matchedItems.length > 0 && (
            <div className="items-group">
              <div className="items-group__head">
                <h3 className="items-group__title">Подобранные позиции</h3>
                <span className="items-group__count">{matchedItems.length}</span>
              </div>
              <ul className="item-list" aria-label="Подобранные позиции">
                {matchedItems.map((item) => (
                  <MatchedItemCard key={item.id} item={item} />
                ))}
              </ul>
            </div>
          )}

          {pendingItems.length > 0 && (
            <div
              className={`items-group${
                matchedItems.length > 0 ? ' items-group--pending' : ''
              }`}
            >
              <div className="items-group__head items-group__head--pending">
                <div>
                  <h3 className="items-group__title">
                    {isReceived ? 'Ожидают подбора' : 'Ещё подбираем'}
                  </h3>
                  <p className="items-group__description">
                    {pendingDescription}
                  </p>
                </div>
                <span className="items-group__count items-group__count--pending">
                  {pendingItems.length}
                </span>
              </div>

              <ul className="item-list" aria-label="Позиции, ожидающие подбора">
                {pendingItems.map((item) => (
                  <PendingItemCard
                    key={item.id}
                    item={item}
                    badgeLabel={
                      isReceived ? 'Ещё не подобрано' : 'Ожидает подбора'
                    }
                    placeholderTitle={
                      isReceived
                        ? 'Подбор ещё не начат'
                        : 'Подбираем у поставщиков'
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
        </>
      )}

      <div className={`items-note items-note--${noteTone}`}>
        <Icon name="info" size={18} />
        <p>{summary.itemsNote}</p>
      </div>
    </section>
  );
}
