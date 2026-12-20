import { invoiceDownloadUrl } from '../api/client';
import type { OrderView } from '../api/types';
import { Icon } from './Icon';
import { Timeline } from './Timeline';

interface StatusHeroProps {
  view: OrderView;
}

export function StatusHero({ view }: StatusHeroProps) {
  const { summary, invoice, processing, stage } = view;

  return (
    <section
      id="status"
      className={`status-hero status-hero--${view.scenario}`}
      aria-labelledby="status-title"
    >
      <div className="status-hero__content">
        <div className="status-hero__kicker-row">
          <span className="eyebrow">Обработка заявки</span>
          <span className="stage-counter">
            Этап {stage.index + 1} из {stage.total}
          </span>
        </div>

        <h2 id="status-title" className="status-hero__title">
          {stage.current.label}
        </h2>

        <p className="status-hero__description">{processing.description}</p>

        {processing.requiresAction ? (
          <div className="action-note action-note--required">
            <span className="action-note__icon" aria-hidden="true">
              <Icon name="warning" size={20} />
            </span>
            <div className="action-note__copy">
              <strong>Нужно ваше действие</strong>
              <span>{processing.actionText}</span>
            </div>
          </div>
        ) : (
          <div className="action-note action-note--calm">
            <span className="action-note__icon" aria-hidden="true">
              <Icon name="check" size={18} />
            </span>
            <div className="action-note__copy">
              <strong>От вас ничего не требуется</strong>
              <span>{processing.buyerNote}</span>
            </div>
          </div>
        )}

        <div className="status-hero__next">
          <span className="status-hero__next-label">Что дальше</span>
          <p>{processing.nextStep}</p>
        </div>
      </div>

      <aside className="summary-card" aria-label="Итог и счёт">
        <div className="summary-card__top">
          <span className="summary-card__label">{summary.label}</span>
          {summary.badge && (
            <span
              className={`badge ${
                summary.badgeTone === 'warning'
                  ? 'badge--warning'
                  : 'badge--success'
              }`}
            >
              {summary.badge}
            </span>
          )}
        </div>

        <div
          className={`summary-card__amount${
            summary.hasEvaluated ? '' : ' summary-card__amount--empty'
          }`}
        >
          {summary.amountText}
        </div>

        <div className="summary-card__progress">
          <div className="summary-card__progress-meta">
            <span>Подобрано</span>
            <strong>
              {summary.matchedCount} из {summary.totalCount}
            </strong>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Подобрано позиций"
            aria-valuemin={0}
            aria-valuemax={summary.totalCount}
            aria-valuenow={summary.matchedCount}
            aria-valuetext={`Подобрано ${summary.matchedCount} из ${summary.totalCount}`}
          >
            <span style={{ width: `${summary.progressPercent}%` }} />
          </div>
        </div>

        <p className="summary-card__note">{summary.note}</p>

        <div className="summary-card__actions">
          {invoice ? (
            <a
              className="button button--primary summary-card__button"
              href={invoiceDownloadUrl(view.number)}
              download={invoice.downloadName}
            >
              <Icon name="download" size={18} />
              <span>{invoice.downloadLabel}</span>
            </a>
          ) : (
            <button
              type="button"
              className="button button--primary summary-card__button"
              disabled
            >
              <Icon name="download" size={18} />
              <span>Счёт ещё не сформирован</span>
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
        <Timeline stages={stage.stages} />
      </div>
    </section>
  );
}
