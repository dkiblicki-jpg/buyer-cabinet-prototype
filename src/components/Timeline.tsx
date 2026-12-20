import { STAGES, getStageState } from '../domain/order';
import { Icon } from './Icon';

interface TimelineProps {
  currentIndex: number;
}

/**
 * Шкала только для этапов обработки заявки. Оплата в неё не входит —
 * для неё есть отдельный блок «Счёт и оплата».
 */
export function Timeline({ currentIndex }: TimelineProps) {
  return (
    <ol className="timeline" aria-label="Этапы обработки заявки">
      {STAGES.map((stage, index) => {
        const state = getStageState(index, currentIndex);

        return (
          <li
            key={stage.id}
            className={`timeline__step timeline__step--${state}`}
            aria-current={state === 'active' ? 'step' : undefined}
          >
            <div className="timeline__marker-row">
              <span className="timeline__marker">
                {state === 'done' ? (
                  <Icon name="check" size={15} />
                ) : (
                  <span aria-hidden="true">{index + 1}</span>
                )}
              </span>
            </div>

            <div className="timeline__copy">
              <span className="timeline__label">{stage.label}</span>
              {state === 'future' ? (
                <span className="timeline__meta">Ожидается</span>
              ) : (
                <time className="timeline__meta" dateTime={stage.dateIso}>
                  {stage.dateLabel}
                </time>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
