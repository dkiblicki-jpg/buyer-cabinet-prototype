import { useEffect, useRef } from 'react';
import { STAGES, type ScenarioId } from '../domain/order';

interface DemoBarProps {
  scenario: ScenarioId;
  onChange: (scenario: ScenarioId) => void;
}

/**
 * Отдельная панель прототипа. Она намеренно не выглядит частью кабинета:
 * проверяющий сразу видит, что состояния можно переключать.
 */
export function DemoBar({ scenario, onChange }: DemoBarProps) {
  const optionsRef = useRef<HTMLDivElement>(null);
  const activeButtonRef = useRef<HTMLButtonElement>(null);

  // На узких экранах панель превращается в горизонтальную ленту.
  // Держим активный сценарий в видимой области, чтобы его название
  // не обрезалось, в том числе после загрузки веб-шрифтов.
  useEffect(() => {
    let cancelled = false;

    const revealActiveChip = () => {
      if (cancelled) return;

      const container = optionsRef.current;
      const active = activeButtonRef.current;
      if (!container || !active) return;
      if (container.scrollWidth <= container.clientWidth + 1) return;

      const containerRect = container.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      const isOutside =
        activeRect.left < containerRect.left || activeRect.right > containerRect.right;
      if (!isOutside) return;

      // Прижимаем активный сценарий к левому краю ленты: так слева
      // не остаётся обрезанного «хвоста» предыдущей кнопки, а справа
      // виден край следующей — это подсказывает, что лента прокручивается.
      const target =
        container.scrollLeft + activeRect.left - containerRect.left - 2;
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      container.scrollTo({
        left: Math.max(0, target),
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
    };

    const frame = window.requestAnimationFrame(revealActiveChip);
    void document.fonts?.ready.then(revealActiveChip);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [scenario]);

  return (
    <aside className="demo-bar" aria-label="Демо-режим прототипа">
      <div className="container demo-bar__inner">
        <div className="demo-bar__label">
          <span className="demo-bar__tag">Демо</span>
          <span className="demo-bar__caption">Сценарий обработки</span>
        </div>

        <div
          ref={optionsRef}
          className="demo-bar__options"
          role="group"
          aria-label="Выберите состояние обработки заявки"
        >
          {STAGES.map((stage, index) => {
            const isActive = stage.id === scenario;
            return (
              <button
                key={stage.id}
                ref={isActive ? activeButtonRef : undefined}
                type="button"
                className={`demo-chip${isActive ? ' demo-chip--active' : ''}`}
                aria-pressed={isActive}
                onClick={() => onChange(stage.id)}
              >
                <span className="demo-chip__number" aria-hidden="true">
                  {index + 1}
                </span>
                <span>{stage.label}</span>
              </button>
            );
          })}
        </div>

        <span className="demo-bar__note">Данные учебные</span>
      </div>
    </aside>
  );
}
