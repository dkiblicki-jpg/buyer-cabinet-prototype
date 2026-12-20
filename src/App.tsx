import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiError,
  fetchOrderView,
  setOrderScenario,
} from './api/client';
import type { OrderView, ScenarioId } from './api/types';
import { DemoBar } from './components/DemoBar';
import { Icon } from './components/Icon';
import { ItemsSection } from './components/ItemsSection';
import { PayerCard } from './components/PayerCard';
import { PaymentCard } from './components/PaymentCard';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { StatusHero } from './components/StatusHero';

const REPOSITORY_URL = 'https://github.com/dkiblicki-jpg/buyer-cabinet-prototype';
const DEFAULT_SCENARIO: ScenarioId = 'matching';

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return 'Произошла неизвестная ошибка. Попробуйте ещё раз.';
}

function requestedScenario(view: OrderView): {
  scenario: ScenarioId;
  valid: boolean;
} {
  const raw = new URLSearchParams(window.location.search).get('scenario');
  if (!raw) return { scenario: DEFAULT_SCENARIO, valid: true };

  const known = view.stage.stages.find((stage) => stage.id === raw);
  return known
    ? { scenario: known.id, valid: true }
    : { scenario: DEFAULT_SCENARIO, valid: false };
}

function writeScenarioToUrl(
  scenario: ScenarioId,
  mode: 'push' | 'replace',
): void {
  const url = new URL(window.location.href);
  if (scenario === DEFAULT_SCENARIO) {
    url.searchParams.delete('scenario');
  } else {
    url.searchParams.set('scenario', scenario);
  }

  const next = `${url.pathname}${url.search}${url.hash}`;
  if (mode === 'push') {
    window.history.pushState({ scenario }, '', next);
  } else {
    window.history.replaceState({ scenario }, '', next);
  }
}

export default function App() {
  const [view, setView] = useState<OrderView | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingScenario, setPendingScenario] = useState<ScenarioId | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const viewRef = useRef<OrderView | null>(null);
  const pendingScenarioRef = useRef<ScenarioId | null>(null);
  const initialLoadStartedRef = useRef(false);

  const commitView = useCallback((next: OrderView) => {
    viewRef.current = next;
    setView(next);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setActionError(null);

    try {
      const fetched = await fetchOrderView();
      const requested = requestedScenario(fetched);
      let next = fetched;
      let syncError: string | null = null;

      if (!requested.valid) {
        // Убираем неизвестный сценарий из адресной строки.
        writeScenarioToUrl(DEFAULT_SCENARIO, 'replace');
      }

      if (fetched.scenario !== requested.scenario) {
        try {
          next = await setOrderScenario(requested.scenario);
        } catch (error) {
          syncError = errorMessage(error);
          // Состояние в БД не изменилось — приводим URL к фактическому этапу.
          writeScenarioToUrl(fetched.scenario, 'replace');
        }
      }

      commitView(next);
      setActionError(syncError);
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [commitView]);

  const applyScenario = useCallback(
    async (target: ScenarioId, mode: 'push' | 'replace') => {
      if (pendingScenarioRef.current) return;

      pendingScenarioRef.current = target;
      setPendingScenario(target);
      setActionError(null);

      try {
        const next = await setOrderScenario(target);
        commitView(next);
        writeScenarioToUrl(next.scenario, mode);
      } catch (error) {
        setActionError(errorMessage(error));
        if (mode === 'replace') {
          // После кнопки «Назад» URL уже изменился — возвращаем его
          // к состоянию, которое реально показано на странице.
          writeScenarioToUrl(
            viewRef.current?.scenario ?? DEFAULT_SCENARIO,
            'replace',
          );
        }
      } finally {
        pendingScenarioRef.current = null;
        setPendingScenario(null);
      }
    },
    [commitView],
  );

  useEffect(() => {
    if (initialLoadStartedRef.current) return;
    initialLoadStartedRef.current = true;
    void load();
  }, [load]);

  useEffect(() => {
    const handlePopState = () => {
      const current = viewRef.current;
      if (!current || pendingScenarioRef.current) return;

      const target = requestedScenario(current).scenario;
      if (target !== current.scenario) {
        void applyScenario(target, 'replace');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [applyScenario]);

  useEffect(() => {
    if (view) {
      document.title = `Заявка № ${view.number} — ${view.stage.current.label} — кабинет покупателя`;
    } else if (loading) {
      document.title = 'Загрузка заявки — кабинет покупателя';
    } else {
      document.title = 'Заявка недоступна — кабинет покупателя';
    }
  }, [view, loading]);

  const handleScenarioSelect = useCallback(
    (scenario: ScenarioId) => {
      if (!viewRef.current || scenario === viewRef.current.scenario) return;
      void applyScenario(scenario, 'push');
    },
    [applyScenario],
  );

  const handleSearchSubmit = useCallback(() => {
    const section = document.getElementById('items');
    if (!section) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }, []);

  const updatedLabel = view?.stage.current.dateLabel ?? '—';

  return (
    <>
      <a className="skip-link" href="#main">
        Перейти к содержанию
      </a>

      <div id="top" className="top-anchor" aria-hidden="true" />

      {view ? (
        <DemoBar
          stages={view.stage.stages}
          current={view.scenario}
          pending={pendingScenario}
          demoMode={view.meta.demoMode}
          onChange={handleScenarioSelect}
        />
      ) : (
        <div className="demo-bar demo-bar--placeholder" aria-hidden="true">
          <div className="container demo-bar__inner">
            <div className="demo-bar__label">
              <span className="demo-bar__tag">Демо</span>
              <span className="demo-bar__caption">
                {loading ? 'Загружаем сценарии…' : 'Демо-режим недоступен'}
              </span>
            </div>
          </div>
        </div>
      )}

      <SiteHeader
        view={view}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
      />

      <main id="main" className="page-shell" tabIndex={-1} aria-busy={loading}>
        {view ? (
          <>
            <div className="page-title-band">
              <div className="container">
                <nav className="breadcrumbs" aria-label="Хлебные крошки">
                  <a href="#top">Главная</a>
                  <span aria-hidden="true">›</span>
                  <span>Заявка № {view.number}</span>
                </nav>

                <div className="page-head">
                  <div className="page-head__copy">
                    <h1 className="page-head__title">Заявка № {view.number}</h1>
                    <p className="page-head__meta">
                      <span>
                        от{' '}
                        <time dateTime={view.createdAt}>{view.createdAtLabel}</time>
                      </span>
                      <span className="page-head__dot" aria-hidden="true">
                        ·
                      </span>
                      <span>{view.payer.name}</span>
                    </p>
                  </div>

                  <div className="page-head__side">
                    <span className="badge badge--neutral">
                      <Icon name="shield" size={14} />
                      Учебная заявка
                    </span>
                    <span className="page-head__updated">
                      Обновлено{' '}
                      {view.stage.current.dateIso ? (
                        <time dateTime={view.stage.current.dateIso}>
                          {updatedLabel}
                        </time>
                      ) : (
                        updatedLabel
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="container page-content">
              {actionError && (
                <div className="inline-alert" role="alert">
                  <Icon name="warning" size={18} />
                  <p>{actionError}</p>
                  <button
                    type="button"
                    className="inline-alert__close"
                    onClick={() => setActionError(null)}
                  >
                    Скрыть
                  </button>
                </div>
              )}

              <StatusHero view={view} />

              <ItemsSection
                view={view}
                searchQuery={searchQuery}
                onClearSearch={() => setSearchQuery('')}
              />

              <div className="details-grid">
                <PaymentCard view={view} />
                <PayerCard payer={view.payer} />
              </div>
            </div>
          </>
        ) : loading ? (
          <div className="container page-content page-content--state">
            <div className="page-state" role="status" aria-live="polite">
              <span className="spinner" aria-hidden="true" />
              <h1 className="page-state__title">Загружаем заявку…</h1>
              <p className="page-state__text">
                Получаем актуальный статус, состав и сумму с сервера.
              </p>
            </div>
          </div>
        ) : (
          <div className="container page-content page-content--state">
            <div className="page-state page-state--error" role="alert">
              <span className="page-state__icon" aria-hidden="true">
                <Icon name="warning" size={24} />
              </span>
              <h1 className="page-state__title">Не удалось загрузить заявку</h1>
              <p className="page-state__text">
                {loadError ?? 'Сервер не ответил. Попробуйте повторить запрос.'}
              </p>
              <button
                className="button button--primary"
                type="button"
                onClick={() => void load()}
              >
                Повторить
              </button>
            </div>
          </div>
        )}
      </main>

      <SiteFooter repositoryUrl={REPOSITORY_URL} />

      {view && (
        <div
          className="visually-hidden"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          Этап обработки: {view.stage.current.label}.{' '}
          {view.processing.requiresAction
            ? 'Требуется ваше действие.'
            : 'Действий от вас не требуется.'}
        </div>
      )}
    </>
  );
}
