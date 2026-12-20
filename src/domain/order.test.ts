import { describe, expect, it } from 'vitest';
import {
  BASE_ITEMS,
  DEMO_ITEM_10_OFFER,
  PAYER,
  REQUEST,
} from '../data/order';
import {
  SCENARIOS,
  formatKopecks,
  getPaymentInfo,
  getScenarioView,
  getStageState,
  isScenarioId,
  pluralizeRu,
  sumMatchedKopecks,
} from './order';

describe('исходные учебные данные', () => {
  it('содержат 10 позиций, из которых 9 подобраны и одна ожидает подбора', () => {
    expect(BASE_ITEMS).toHaveLength(10);
    expect(BASE_ITEMS.filter((item) => item.status === 'matched')).toHaveLength(9);
    expect(BASE_ITEMS.filter((item) => item.status === 'pending')).toHaveLength(1);
    expect(BASE_ITEMS[9].id).toBe(10);
    expect(BASE_ITEMS[9].supplierName).toBeNull();
    expect(BASE_ITEMS[9].unitPriceKopecks).toBeNull();
  });

  it('итог по подобранным позициям равен 131 786 ₽', () => {
    expect(sumMatchedKopecks(BASE_ITEMS)).toBe(REQUEST.sourceTotalKopecks);
    expect(REQUEST.sourceTotalKopecks).toBe(13_178_600);
    expect(formatKopecks(sumMatchedKopecks(BASE_ITEMS))).toBe('131 786 ₽');
  });

  it('сумма каждой подобранной позиции сходится с количеством и ценой', () => {
    for (const item of BASE_ITEMS.filter((entry) => entry.status === 'matched')) {
      expect(item.unitPriceKopecks).not.toBeNull();
      expect(item.lineTotalKopecks).toBe(item.quantity * (item.unitPriceKopecks ?? 0));
    }
  });

  it('реквизиты плательщика помечены как учебные', () => {
    expect(PAYER.isFictional).toBe(true);
    expect(PAYER.note).toMatch(/Не для реальных платежей/);
    expect(PAYER.inn).toBe('0000000000');
  });
});

describe('сценарии обработки', () => {
  it('базовый сценарий «Подбираем товары» соответствует данным задания', () => {
    const view = getScenarioView('matching');

    expect(view.matchedCount).toBe(9);
    expect(view.pendingCount).toBe(1);
    expect(view.totalKopecks).toBe(13_178_600);
    expect(view.pendingItems[0].clientName).toBe('Тройник DN160/110 45°');
    expect(view.invoice?.kind).toBe('preliminary');
    expect(view.payment.state).toBe('preliminary');
    expect(view.copy.requiresAction).toBe(false);
  });

  it('в сценарии «Заявка получена» ещё нет ни одной оценки и счёта', () => {
    const view = getScenarioView('received');

    expect(view.matchedCount).toBe(0);
    expect(view.pendingCount).toBe(10);
    expect(view.invoice).toBeNull();
    expect(view.payment.state).toBe('not_issued');
    expect(view.copy.requiresAction).toBe(false);
  });

  it('в сценарии «Предложение готово» подобраны все 10 позиций и нужен ответ покупателя', () => {
    const view = getScenarioView('proposal');
    const expectedTotal =
      REQUEST.sourceTotalKopecks + DEMO_ITEM_10_OFFER.lineTotalKopecks;

    expect(view.matchedCount).toBe(10);
    expect(view.pendingCount).toBe(0);
    expect(view.totalKopecks).toBe(expectedTotal);
    expect(formatKopecks(view.totalKopecks)).toBe('136 546 ₽');
    expect(view.invoice?.kind).toBe('final');
    expect(view.payment.state).toBe('awaiting_payment');
    expect(view.copy.requiresAction).toBe(true);
  });

  it('оплата — отдельное состояние: в «Передано поставщику» она уже получена', () => {
    const view = getScenarioView('in_progress');

    expect(view.payment.state).toBe('paid');
    expect(view.invoice?.kind).toBe('final');
    expect(view.copy.requiresAction).toBe(false);
  });

  it('позиция 10 получает предложение только после завершения подбора', () => {
    expect(getScenarioView('matching').items[9]).toMatchObject({
      supplierName: null,
      unitPriceKopecks: null,
      status: 'pending',
    });
    expect(getScenarioView('proposal').items[9]).toMatchObject({
      supplierName: DEMO_ITEM_10_OFFER.supplierName,
      supplierSku: 'DEMO-010',
      unitPriceKopecks: 119_000,
      lineTotalKopecks: 476_000,
      status: 'matched',
    });
  });
});

describe('вспомогательные функции', () => {
  it('определяет этапы таймлайна относительно текущего', () => {
    expect(getStageState(0, 1)).toBe('done');
    expect(getStageState(1, 1)).toBe('active');
    expect(getStageState(2, 1)).toBe('future');
  });

  it('распознаёт только известные сценарии из URL', () => {
    for (const scenario of SCENARIOS) {
      expect(isScenarioId(scenario)).toBe(true);
    }
    expect(isScenarioId('unknown')).toBe(false);
    expect(isScenarioId(null)).toBe(false);
  });

  it('склоняет названия позиций по-русски', () => {
    expect(pluralizeRu(1, 'позиция', 'позиции', 'позиций')).toBe('позиция');
    expect(pluralizeRu(2, 'позиция', 'позиции', 'позиций')).toBe('позиции');
    expect(pluralizeRu(5, 'позиция', 'позиции', 'позиций')).toBe('позиций');
    expect(pluralizeRu(11, 'позиция', 'позиции', 'позиций')).toBe('позиций');
    expect(pluralizeRu(21, 'позиция', 'позиции', 'позиций')).toBe('позиция');
  });

  it('оплата не влияет на статус подбора, но имеет собственные подписи', () => {
    expect(getPaymentInfo('matching').label).toBe('Предварительный счёт');
    expect(getPaymentInfo('proposal').label).toBe('Ожидает оплаты');
    expect(getPaymentInfo('in_progress').label).toBe('Оплачен');
    expect(getPaymentInfo('in_progress').paidAtLabel).toBe('20 дек, 14:10');
  });
});
