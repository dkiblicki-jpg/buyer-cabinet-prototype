import type { StageView } from '../api/types';
import { Icon } from './Icon';

interface TimelineProps {
  stages: StageView[];
}

/**
 * Шкала только для этапов обработки заявки. Оплата в неё не входит —
 * для неё есть отдельный блок «Счёт и оплата».
 */
export function Timeline({ stages }: TimelineProps) {
  return (
    <ol className="timeline" aria-label="Этапы обработки заявки">
      {stages.map((stage, index) => (
        <li
          key={stage.id}
          className={`timeline__step timeline__step--${stage.state}`}
          aria-current={stage.state === 'active' ? 'step' : undefined}
        >
          <div className="timeline__marker-row">
            <span className="timeline__marker">
              {stage.state === 'done' ? (
                <Icon name="check" size={15} />
              ) : (
                <span aria-hidden="true">{index + 1}</span>
              )}
            </span>
          </div>

          <div className="timeline__copy">
            <span className="timeline__label">{stage.label}</span>
            {stage.state === 'future' || !stage.dateLabel ? (
              <span className="timeline__meta">Ожидается</span>
            ) : (
              <time className="timeline__meta" dateTime={stage.dateIso ?? undefined}>
                {stage.dateLabel}
              </time>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
