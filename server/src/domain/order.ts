import {
  SCENARIOS,
  type InvoiceKind,
  type InvoiceView,
  type ItemStatus,
  type OfferData,
  type OrderItemView,
  type OrderView,
  type PaymentState,
  type PaymentTone,
  type PaymentView,
  type ProcessingView,
  type ScenarioId,
  type StageState,
  type StageView,
  type StoredInvoice,
  type StoredOrder,
  type StoredOrderItem,
  type SummaryView,
} from './types';

export const REQUEST_CREATED_AT = '2026-12-19T09:40:00+03:00';

export interface StageDefinition {
  id: ScenarioId;
  label: string;
  /** Момент наступления этапа в учебном сценарии. */
  occurredAt: string;
}

export const STAGE_DEFINITIONS: readonly StageDefinition[] = [
  {
    id: 'received',
    label: 'Заявка получена',
    occurredAt: '2026-12-19T10:24:00+03:00',
  },
  {
    id: 'matching',
    label: 'Подбираем товары',
    occurredAt: '2026-12-19T11:05:00+03:00',
  },
  {
    id: 'proposal',
    label: 'Предложение готово',
    occurredAt: '2026-12-20T09:15:00+03:00',
  },
  {
    id: 'in_progress',
    label: 'Передано поставщику',
    occurredAt: '2026-12-20T14:30:00+03:00',
  },
];

export const COMPLETION_OFFER: OfferData = {
  supplierName: 'Тройник ПВХ для наружной канализации DN160/110, 45°',
  supplierSku: 'DEMO-010',
  unitPriceKopecks: 119_000,
  lineTotalKopecks: 476_000,
  shippingEta: '5-7 рабочих дней после оплаты',
};

export const COMPLETION_ITEM_ID = 10;

export const INVOICE_CREATED_AT: Record<InvoiceKind, string> = {
  preliminary: '2026-12-19T19:15:00+03:00',
  final: '2026-12-20T09:15:00+03:00',
};

export const PAYMENT_PAID_AT = '2026-12-20T14:10:00+03:00';

export const PAYMENT_STATE_BY_SCENARIO: Record<ScenarioId, PaymentState> = {
  received: 'not_issued',
  matching: 'preliminary',
  proposal: 'awaiting_payment',
  in_progress: 'paid',
};

export const CURRENT_INVOICE_KIND_BY_SCENARIO: Record<ScenarioId, InvoiceKind | null> = {
  received: null,
  matching: 'preliminary',
  proposal: 'final',
  in_progress: 'final',
};

const PAYMENT_COPY: Record<
  PaymentState,
  { label: string; tone: PaymentTone; note: string }
> = {
  not_issued: {
    label: 'Счёт не сформирован',
    tone: 'neutral',
    note: 'Счёт появится после того, как товары будут подобраны. Оплата пока не формируется.',
  },
  preliminary: {
    label: 'Предварительный счёт',
    tone: 'warning',
    note: 'Оплата пока не требуется: документ предварительный и включает только уже подобранные позиции. После подбора оставшихся позиций счёт будет обновлён.',
  },
  awaiting_payment: {
    label: 'Ожидает оплаты',
    tone: 'warning',
    note: 'Счёт готов к оплате. Оплата — отдельный от подбора процесс: после неё заявка перейдёт на этап «Передано поставщику».',
  },
  paid: {
    label: 'Оплачен',
    tone: 'success',
    note: 'Оплата получена. Заявка передана поставщику — дальше идёт обработка и отгрузка заказа.',
  },
};

export function isScenarioId(value: unknown): value is ScenarioId {
  return typeof value === 'string' && (SCENARIOS as readonly string[]).includes(value);
}

export function isPaymentState(value: unknown): value is PaymentState {
  return (
    value === 'not_issued' ||
    value === 'preliminary' ||
    value === 'awaiting_payment' ||
    value === 'paid'
  );
}

export function isInvoiceKind(value: unknown): value is InvoiceKind {
  return value === 'preliminary' || value === 'final';
}

export function pluralizeRu(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

function formatShortDateTime(iso: string): string {
  const parts = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Europe/Moscow',
  }).formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((entry) => entry.type === type)?.value ?? '';
  const month = part('month').replace(/\./g, '');

  return `${part('day')} ${month}, ${part('hour')}:${part('minute')}`;
}

function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Moscow',
  })
    .format(new Date(iso))
    .replace(' г.', '');
}

export function formatKopecks(kopecks: number, fractionDigits = 0): string {
  const formatted = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })
    .format(kopecks / 100)
    .replace(/[\u00A0\u202F]/g, ' ');

  return `${formatted} ₽`;
}

export function getStageState(stageIndex: number, currentIndex: number): StageState {
  if (stageIndex < currentIndex) return 'done';
  if (stageIndex === currentIndex) return 'active';
  return 'future';
}

export function dateLabelForStage(iso: string | undefined): string | null {
  return iso ? formatShortDateTime(iso) : null;
}

export function payDateLabel(iso: string | null): string | null {
  return iso ? formatShortDateTime(iso) : null;
}

export function invoiceDateLabel(iso: string): string {
  return formatLongDate(iso);
}

export function invoiceTitle(kind: InvoiceKind): string {
  return kind === 'preliminary' ? 'Предварительный счёт' : 'Счёт';
}

export function invoiceDownloadName(kind: InvoiceKind, number: string): string {
  const suffix = number.replace(/[^A-Za-z0-9-]/g, '');
  return kind === 'preliminary'
    ? `predvaritelnyy-schet-${suffix}.pdf`
    : `schet-${suffix}.pdf`;
}

function resolveOffer(
  item: StoredOrderItem,
  scenario: ScenarioId,
): OfferData | null {
  if (scenario === 'received') return null;
  if (scenario === 'matching') return item.base;
  return item.completion ?? item.base;
}

function resolveItems(
  items: readonly StoredOrderItem[],
  scenario: ScenarioId,
): OrderItemView[] {
  return items.map((item) => {
    const offer = resolveOffer(item, scenario);
    const status: ItemStatus = offer ? 'matched' : 'pending';

    return {
      id: item.id,
      clientName: item.clientName,
      supplierName: offer?.supplierName ?? null,
      supplierSku: offer?.supplierSku ?? null,
      quantity: item.quantity,
      unit: item.unit,
      unitPriceKopecks: offer?.unitPriceKopecks ?? null,
      lineTotalKopecks: offer?.lineTotalKopecks ?? null,
      shippingEta: offer?.shippingEta ?? null,
      status,
    };
  });
}

function buildSummary(
  scenario: ScenarioId,
  items: readonly OrderItemView[],
): SummaryView {
  const matched = items.filter((item) => item.status === 'matched');
  const pending = items.filter((item) => item.status === 'pending');
  const matchedCount = matched.length;
  const pendingCount = pending.length;
  const totalCount = items.length;
  const totalKopecks = matched.reduce(
    (sum, item) => sum + (item.lineTotalKopecks ?? 0),
    0,
  );
  const hasEvaluated = matchedCount > 0;
  const hasPending = pendingCount > 0;

  const badge =
    scenario === 'received'
      ? null
      : scenario === 'matching'
        ? 'Предварительно'
        : 'Итог окончательный';
  const badgeTone =
    scenario === 'received' ? null : scenario === 'matching' ? 'warning' : 'success';

  let label = 'Итог по заявке';
  if (hasEvaluated && hasPending) label = 'Итог по подобранным позициям';

  let note: string;
  let itemsNote: string;

  if (!hasEvaluated) {
    note = 'Сумма появится, когда мы подберём товары.';
    itemsNote =
      'Пока ни одна позиция не оценена — итог не рассчитан. Он появится, когда мы подберём товары.';
  } else if (hasPending) {
    const pendingIds = pending.map((item) => item.id).join(', ');
    const pendingSubject =
      pendingCount === 1 ? `Позиция ${pendingIds}` : `Позиции ${pendingIds}`;
    const pendingPredicate =
      pendingCount === 1
        ? 'пока не оценена и не входит'
        : 'пока не оценены и не входят';
    const afterMatching =
      pendingCount === 1 ? 'после её подбора' : 'после их подбора';
    const invoiceWord =
      scenario === 'matching' ? 'предварительный счёт' : 'счёт';

    note = `Ещё ${pendingCount} ${pluralizeRu(pendingCount, 'позиция', 'позиции', 'позиций')} в работе — итог может измениться.`;
    itemsNote = `В сумму ${formatKopecks(totalKopecks)} включены только подобранные позиции — ${matchedCount} из ${totalCount}. ${pendingSubject} ${pendingPredicate} в ${invoiceWord} — ${afterMatching} итог и счёт будут пересчитаны.`;
  } else {
    note = 'Итог окончательный: все позиции подобраны.';
    itemsNote = `В итог включены все ${totalCount} ${pluralizeRu(totalCount, 'позиция', 'позиции', 'позиций')}. Цены и сроки зафиксированы в предложении.`;
  }

  return {
    matchedCount,
    pendingCount,
    totalCount,
    totalKopecks,
    hasEvaluated,
    hasPending,
    label,
    amountText: hasEvaluated ? formatKopecks(totalKopecks) : 'Пока не рассчитан',
    badge,
    badgeTone,
    note,
    itemsNote,
    progressPercent:
      totalCount === 0 ? 0 : Math.round((matchedCount / totalCount) * 100),
  };
}

function buildProcessing(
  scenario: ScenarioId,
  matchedCount: number,
  pendingCount: number,
  totalCount: number,
): ProcessingView {
  switch (scenario) {
    case 'received':
      return {
        description:
          'Заявка поступила в работу. Проверяем состав и начинаем подбор товаров у поставщиков.',
        nextStep: 'Подобрать товары у поставщиков и зафиксировать цены.',
        requiresAction: false,
        actionText: null,
        buyerNote: 'Менеджер проверит заявку — от вас сейчас ничего не требуется.',
      };
    case 'matching':
      return {
        description: `Сверяем позиции с каталогами поставщиков. Подобрано ${matchedCount} из ${totalCount}; ещё ${pendingCount} ${pluralizeRu(pendingCount, 'позиция', 'позиции', 'позиций')} в работе.`,
        nextStep:
          pendingCount === 1
            ? 'Подобрать оставшуюся позицию и сформировать окончательное предложение.'
            : 'Подобрать оставшиеся позиции и сформировать окончательное предложение.',
        requiresAction: false,
        actionText: null,
        buyerNote:
          pendingCount === 1
            ? 'Мы сообщим, когда последняя позиция будет подобрана, и обновим счёт.'
            : 'Мы сообщим, когда все позиции будут подобраны, и обновим счёт.',
      };
    case 'proposal':
      return {
        description: `Все ${totalCount} ${pluralizeRu(totalCount, 'позиция', 'позиции', 'позиций')} подобраны, цены и сроки зафиксированы. Предложение и счёт готовы.`,
        nextStep:
          'После оплаты передадим заявку поставщику и начнём подготовку к отгрузке.',
        requiresAction: true,
        actionText:
          'Проверьте состав предложения и оплатите счёт. Счёт уже доступен для скачивания.',
        buyerNote: null,
      };
    case 'in_progress':
      return {
        description:
          'Оплата получена. Заявка передана поставщику, товары готовятся к отгрузке.',
        nextStep: 'Отгрузка товаров поставщиком. Сроки указаны в каждой позиции.',
        requiresAction: false,
        actionText: null,
        buyerNote: 'Мы сообщим, когда заказ будет отгружен.',
      };
  }
}

function buildPayment(stored: StoredOrder): PaymentView {
  const copy = PAYMENT_COPY[stored.payment.state];

  return {
    state: stored.payment.state,
    label: copy.label,
    tone: copy.tone,
    note: copy.note,
    paidAt: stored.payment.paidAt,
    paidAtLabel: payDateLabel(stored.payment.paidAt),
  };
}

function buildInvoice(
  invoice: StoredInvoice,
  scenario: ScenarioId,
): InvoiceView {
  const downloadLabel =
    invoice.kind === 'preliminary'
      ? 'Скачать предварительный счёт'
      : scenario === 'in_progress'
        ? 'Скачать счёт PDF'
        : 'Скачать счёт для оплаты';

  return {
    kind: invoice.kind,
    number: invoice.number,
    title: invoiceTitle(invoice.kind),
    createdAt: invoice.createdAt,
    createdAtLabel: invoiceDateLabel(invoice.createdAt),
    downloadName: invoiceDownloadName(invoice.kind, invoice.number),
    downloadLabel,
    isTraining: invoice.isTraining,
  };
}

export function buildOrderView(
  stored: StoredOrder,
  options: { demoMode: boolean; generatedAt?: string },
): OrderView {
  const scenario = stored.scenario;
  const stageIndex = SCENARIOS.indexOf(scenario);
  const stages: StageView[] = STAGE_DEFINITIONS.map((definition, index) => {
    const state = getStageState(index, stageIndex);
    const occurredAt =
      index <= stageIndex
        ? (stored.events[definition.id] ?? definition.occurredAt)
        : undefined;

    return {
      id: definition.id,
      label: definition.label,
      state,
      dateIso: occurredAt ?? null,
      dateLabel: dateLabelForStage(occurredAt),
    };
  });

  const items = resolveItems(stored.items, scenario);
  const summary = buildSummary(scenario, items);
  const currentInvoiceKind = CURRENT_INVOICE_KIND_BY_SCENARIO[scenario];
  const storedInvoice = currentInvoiceKind
    ? stored.invoices.find((invoice) => invoice.kind === currentInvoiceKind)
    : undefined;

  return {
    scenario,
    number: stored.number,
    createdAt: stored.createdAt,
    createdAtLabel: formatLongDate(stored.createdAt),
    currency: stored.currency,
    payer: { ...stored.payer },
    stage: {
      index: stageIndex,
      total: STAGE_DEFINITIONS.length,
      current: stages[stageIndex],
      stages,
    },
    processing: buildProcessing(
      scenario,
      summary.matchedCount,
      summary.pendingCount,
      summary.totalCount,
    ),
    items,
    summary,
    invoice: storedInvoice ? buildInvoice(storedInvoice, scenario) : null,
    payment: buildPayment(stored),
    meta: {
      demoMode: options.demoMode,
      generatedAt: options.generatedAt ?? new Date().toISOString(),
    },
  };
}
