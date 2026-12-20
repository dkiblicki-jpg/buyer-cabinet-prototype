import {
  STAGES,
  formatKopecks,
  getPublicInvoiceUrl,
  pluralizeRu,
  type ScenarioView,
} from '../domain/order';
import { Icon } from './Icon';
import { Timeline } from './Timeline';

interface StatusHeroProps {
  view: ScenarioView;
}

export function StatusHero({ view }: StatusHeroProps) {
  const {
    scenario,
    currentStage,
    stageIndex,
    matchedCount,
    pendingCount,
    totalCount,
    totalKopecks,
    invoice,
    copy,
  } = view;

  const hasEvaluated = matchedCount > 0;
  const hasPending = pendingCount > 0;
  const progress = totalCount === 0 ? 0 : Math.round((matchedCount / totalCount) * 100);

  const summaryLabel = hasEvaluated && hasPending ? 'Итог по подобранным позициям' : 'Итог по заявке';
  const summaryAmount = hasEvaluated ? formatKopecks(totalKopecks) : 'Пока не рассчитан';
  const summaryBadge = hasPending && hasEvaluated ? 'Предварительно' : null;

  let summaryNote: string;
  if (!hasEvaluated) {
    summaryNote = 'Сумма появится, когда мы подберём товары.';
  } else if (hasPending) {
    const pendingWord = pluralizeRu(pendingCount, 'позиция', 'позиции', 'позиций');
    summaryNote = `Ещё ${pendingCount} ${pendingWord} в работе — итог может измениться.`;
  } else {
    summaryNote = 'Итог окончательный: все позиции подобраны.';
  }

  const invoiceButtonLabel =
    invoice?.kind === 'preliminary'
      ? 'Скачать предварительный счёт'
      : invoice
        ? 'Скачать счёт PDF'
        : 'Счёт ещё не сформирован';

  return (
    <section
      className={`status-hero status-hero--${scenario}`}
      aria-labelledby="status-title"
    >
      <div className="status-hero__content">
        <div className="status-hero__kicker-row">
          <span className="eyebrow eyebrow--light">Обработка заявки</span>
          <span className="stage-counter">
            Этап {stageIndex + 1} из {STAGES.length}
          </span>
        </div>

        <h2 id="status-title" className="status-hero__title">
          {currentStage.label}
        </h2>

        <p className="status-hero__description">{copy.description}</p>

        {copy.requiresAction ? (
          <div className="action-note action-note--required">
            <span className="action-note__icon" aria-hidden="true">
              <Icon name="warning" size={20} />
            </span>
            <div className="action-note__copy">
              <strong>Нужно ваше действие</strong>
              <span>{copy.actionText}</span>
            </div>
          </div>
        ) : (
          <div className="action-note action-note--calm">
            <span className="action-note__icon" aria-hidden="true">
              <Icon name="check" size={18} />
            </span>
            <div className="action-note__copy">
              <strong>От вас ничего не требуется</strong>
              <span>{copy.buyerNote}</span>
            </div>
          </div>
        )}

        <div className="status-hero__next">
          <span className="status-hero__next-label">Что дальше</span>
          <p>{copy.nextStep}</p>
        </div>
      </div>

      <aside className="summary-card" aria-label="Итог и счёт">
        <div className="summary-card__top">
          <span className="summary-card__label">{summaryLabel}</span>
          {summaryBadge && (
            <span className="badge badge--warning">{summaryBadge}</span>
          )}
        </div>

        <div
          className={`summary-card__amount${
            hasEvaluated ? '' : ' summary-card__amount--empty'
          }`}
        >
          {summaryAmount}
        </div>

        <div className="summary-card__progress">
          <div className="summary-card__progress-meta">
            <span>Подобрано</span>
            <strong>
              {matchedCount} из {totalCount}
            </strong>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Подобрано позиций"
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-valuenow={matchedCount}
            aria-valuetext={`Подобрано ${matchedCount} из ${totalCount}`}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>

        <p className="summary-card__note">{summaryNote}</p>

        <div className="summary-card__actions">
          {invoice ? (
            <a
              className="button button--primary summary-card__button"
              href={getPublicInvoiceUrl(invoice.file)}
              download={invoice.downloadName}
            >
              <Icon name="download" size={18} />
              <span>{invoiceButtonLabel}</span>
            </a>
          ) : (
            <button
              type="button"
              className="button button--primary summary-card__button"
              disabled
            >
              <Icon name="download" size={18} />
              <span>{invoiceButtonLabel}</span>
            </button>
          )}

          <span className="summary-card__file">
            {invoice
              ? `PDF · ${invoice.number} · учебный документ`
              : 'Счёт появится после начала подбора'}
          </span>
        </div>
      </aside>

      <div className="status-hero__timeline">
        <Timeline currentIndex={stageIndex} />
      </div>
    </section>
  );
}
