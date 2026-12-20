import { useEffect, useRef } from 'react';
import type { ScenarioId, StageView } from '../api/types';

interface DemoBarProps {
  stages: StageView[];
  current: ScenarioId;
  pending: ScenarioId | null;
  demoMode: boolean;
  onChange: (scenario: ScenarioId) => void;
}

/**
 * Панель прототипа. Намеренно отделена от интерфейса кабинета:
 * проверяющий сразу видит, что состояния переключаются.
 */
export function DemoBar({
  stages,
  current,
  pending,
  demoMode,
  onChange,
}: DemoBarProps) {
  const optionsRef = useRef<HTMLDivElement>(null);
  const activeButtonRef = useRef<HTMLButtonElement>(null);

  // На узких экранах панель превращается в горизонтальную ленту.
  // Держим активный сценарий в видимой области, в том числе после
  // загрузки веб-шрифтов.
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
        activeRect.left < containerRect.left ||
        activeRect.right > containerRect.right;
      if (!isOutside) return;

      const target = container.scrollLeft + activeRect.left - containerRect.left - 2;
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
  }, [current, stages]);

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
          aria-busy={pending !== null}
        >
          {stages.map((stage, index) => {
            const isActive = stage.id === current;
            const isPending = pending === stage.id;

            return (
              <button
                key={stage.id}
                ref={isActive ? activeButtonRef : undefined}
                type="button"
                className={`demo-chip${isActive ? ' demo-chip--active' : ''}${
                  isPending ? ' demo-chip--pending' : ''
                }`}
                aria-pressed={isActive}
                disabled={pending !== null || !demoMode}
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

        <span className="demo-bar__note">
          {pending
            ? 'Обновляем…'
            : demoMode
              ? 'Данные учебные'
              : 'Демо отключено'}
        </span>
      </div>
    </aside>
  );
}
