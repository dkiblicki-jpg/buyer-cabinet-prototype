import { useEffect, useMemo, useState } from 'react';
import { DemoBar } from './components/DemoBar';
import { Icon } from './components/Icon';
import { ItemsSection } from './components/ItemsSection';
import { PayerCard } from './components/PayerCard';
import { PaymentCard } from './components/PaymentCard';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { StatusHero } from './components/StatusHero';
import { PAYER, REQUEST } from './data/order';
import {
  DEFAULT_SCENARIO,
  getScenarioView,
  isScenarioId,
  type ScenarioId,
} from './domain/order';

const REPOSITORY_URL = 'https://github.com/dkiblicki-jpg/buyer-cabinet-prototype';

function readScenarioFromUrl(): ScenarioId {
  const value = new URLSearchParams(window.location.search).get('scenario');
  return isScenarioId(value) ? value : DEFAULT_SCENARIO;
}

export default function App() {
  const [scenario, setScenario] = useState<ScenarioId>(readScenarioFromUrl);
  const view = useMemo(() => getScenarioView(scenario), [scenario]);

  useEffect(() => {
    const handlePopState = () => setScenario(readScenarioFromUrl());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title = `Заявка № ${REQUEST.number} — ${view.currentStage.label} — кабинет покупателя`;
  }, [view.currentStage.label]);

  const handleScenarioChange = (next: ScenarioId) => {
    if (next === scenario) return;

    setScenario(next);

    const url = new URL(window.location.href);
    if (next === DEFAULT_SCENARIO) {
      url.searchParams.delete('scenario');
    } else {
      url.searchParams.set('scenario', next);
    }
    window.history.pushState({ scenario: next }, '', url);
  };

  const liveMessage = `Этап обработки: ${view.currentStage.label}. ${
    view.copy.requiresAction
      ? 'Требуется ваше действие.'
      : 'Действий от вас не требуется.'
  }`;

  return (
    <>
      <a className="skip-link" href="#main">
        Перейти к содержанию
      </a>

      <DemoBar scenario={scenario} onChange={handleScenarioChange} />

      <SiteHeader />

      <main id="main" className="container page" tabIndex={-1}>
        <div className="page-head">
          <div className="page-head__copy">
            <p className="eyebrow">Кабинет покупателя · Заявка</p>
            <h1 className="page-head__title">Заявка № {REQUEST.number}</h1>
            <p className="page-head__meta">
              <span>
                от{' '}
                <time dateTime={REQUEST.createdAt}>{REQUEST.createdAtLabel}</time>
              </span>
              <span className="page-head__dot" aria-hidden="true">
                ·
              </span>
              <span>{PAYER.name}</span>
            </p>
          </div>

          <div className="page-head__side">
            <span className="badge badge--neutral">
              <Icon name="shield" size={14} />
              Учебная заявка
            </span>
            <span className="page-head__updated">
              Обновлено{' '}
              <time dateTime={view.currentStage.dateIso}>
                {view.currentStage.dateLabel}
              </time>
            </span>
          </div>
        </div>

        <StatusHero view={view} />

        <ItemsSection view={view} />

        <div className="details-grid">
          <PaymentCard view={view} />
          <PayerCard />
        </div>
      </main>

      <SiteFooter repositoryUrl={REPOSITORY_URL} />

      <div className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>
    </>
  );
}
