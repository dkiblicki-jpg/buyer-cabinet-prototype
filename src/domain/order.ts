import {
  BASE_ITEMS,
  DEMO_ITEM_10_OFFER,
  INVOICE,
  type ItemStatus,
} from '../data/order';

/**
 * Сценарии соответствуют этапам обработки заявки. Это не товарные статусы
 * оплаты: оплата описана отдельной моделью `PaymentState`.
 */
export const SCENARIOS = [
  'received',
  'matching',
  'proposal',
  'in_progress',
] as const;

export type ScenarioId = (typeof SCENARIOS)[number];
export type PaymentState = 'not_issued' | 'preliminary' | 'awaiting_payment' | 'paid';
export type StageState = 'done' | 'active' | 'future';
export type InvoiceKind = 'preliminary' | 'final';

export interface StageDefinition {
  id: ScenarioId;
  label: string;
  dateIso: string;
  dateLabel: string;
}

export const STAGES: readonly StageDefinition[] = [
  {
    id: 'received',
    label: 'Заявка получена',
    dateIso: '2026-12-19T10:24:00+03:00',
    dateLabel: '19 дек, 10:24',
  },
  {
    id: 'matching',
    label: 'Подбираем товары',
    dateIso: '2026-12-19T11:05:00+03:00',
    dateLabel: '19 дек, 11:05',
  },
  {
    id: 'proposal',
    label: 'Предложение готово',
    dateIso: '2026-12-20T09:15:00+03:00',
    dateLabel: '20 дек, 09:15',
  },
  {
    id: 'in_progress',
    label: 'Передано поставщику',
    dateIso: '2026-12-20T14:30:00+03:00',
    dateLabel: '20 дек, 14:30',
  },
];

export const DEFAULT_SCENARIO: ScenarioId = 'matching';

export interface OrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
}

export interface InvoiceInfo {
  kind: InvoiceKind;
  number: string;
  title: string;
  file: string;
  downloadName: string;
  createdAtLabel: string;
  isTraining: boolean;
}

export interface PaymentInfo {
  state: PaymentState;
  label: string;
  tone: 'neutral' | 'warning' | 'success';
  note: string;
  paidAtLabel: string | null;
}

export interface ProcessingCopy {
  description: string;
  nextStep: string;
  requiresAction: boolean;
  actionText: string | null;
  buyerNote: string | null;
}

export interface ScenarioView {
  scenario: ScenarioId;
  stageIndex: number;
  currentStage: StageDefinition;
  items: OrderItem[];
  matchedItems: OrderItem[];
  pendingItems: OrderItem[];
  matchedCount: number;
  pendingCount: number;
  totalCount: number;
  totalKopecks: number;
  invoice: InvoiceInfo | null;
  payment: PaymentInfo;
  copy: ProcessingCopy;
}

export const PAYMENT_LABELS: Record<PaymentState, Pick<PaymentInfo, 'label' | 'tone'>> = {
  not_issued: { label: 'Счёт не сформирован', tone: 'neutral' },
  preliminary: { label: 'Предварительный счёт', tone: 'warning' },
  awaiting_payment: { label: 'Ожидает оплаты', tone: 'warning' },
  paid: { label: 'Оплачен', tone: 'success' },
};

/**
 * Русская форма числительного: 1 позиция / 2 позиции / 5 позиций.
 */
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

export function isScenarioId(value: string | null): value is ScenarioId {
  return value !== null && (SCENARIOS as readonly string[]).includes(value);
}

function asPending(item: (typeof BASE_ITEMS)[number]): OrderItem {
  return {
    ...item,
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: 'pending',
  };
}

/**
 * Одна и та же заявка показывает разный прогресс в зависимости от
 * выбранного демо-сценария. Позиция 10 в базовом сценарии остаётся без
 * предложения; в сценариях после подбора используется учебное продолжение.
 */
export function getItemsForScenario(scenario: ScenarioId): OrderItem[] {
  if (scenario === 'received') {
    return BASE_ITEMS.map(asPending);
  }

  return BASE_ITEMS.map((item) => {
    if (item.id !== 10) return { ...item };
    if (scenario === 'matching') return { ...item };

    return {
      ...item,
      ...DEMO_ITEM_10_OFFER,
      status: 'matched' as const,
    };
  });
}

export function sumMatchedKopecks(items: readonly OrderItem[]): number {
  return items.reduce(
    (sum, item) => sum + (item.status === 'matched' ? (item.lineTotalKopecks ?? 0) : 0),
    0,
  );
}

export function getInvoiceForScenario(scenario: ScenarioId): InvoiceInfo | null {
  if (scenario === 'received') return null;

  if (scenario === 'matching') {
    return {
      kind: 'preliminary',
      number: INVOICE.number,
      title: INVOICE.preliminary.title,
      file: INVOICE.preliminary.file,
      downloadName: INVOICE.preliminary.downloadName,
      createdAtLabel: '19 декабря 2026',
      isTraining: INVOICE.isTraining,
    };
  }

  return {
    kind: 'final',
    number: INVOICE.number,
    title: INVOICE.final.title,
    file: INVOICE.final.file,
    downloadName: INVOICE.final.downloadName,
    createdAtLabel: '20 декабря 2026',
    isTraining: INVOICE.isTraining,
  };
}

export function getPaymentInfo(scenario: ScenarioId): PaymentInfo {
  switch (scenario) {
    case 'received':
      return {
        state: 'not_issued',
        ...PAYMENT_LABELS.not_issued,
        note: 'Счёт появится после того, как товары будут подобраны. Оплата пока не формируется.',
        paidAtLabel: null,
      };
    case 'matching':
      return {
        state: 'preliminary',
        ...PAYMENT_LABELS.preliminary,
        note: 'Оплата пока не требуется: документ предварительный и включает только уже подобранные позиции. После подбора оставшихся позиций счёт будет обновлён.',
        paidAtLabel: null,
      };
    case 'proposal':
      return {
        state: 'awaiting_payment',
        ...PAYMENT_LABELS.awaiting_payment,
        note: 'Счёт готов к оплате. Оплата — отдельный от подбора процесс: после неё заявка перейдёт на этап «Передано поставщику».',
        paidAtLabel: null,
      };
    case 'in_progress':
      return {
        state: 'paid',
        ...PAYMENT_LABELS.paid,
        note: 'Оплата получена. Заявка передана поставщику — дальше идёт обработка и отгрузка заказа.',
        paidAtLabel: '20 дек, 14:10',
      };
  }
}

export function getProcessingCopy(
  scenario: ScenarioId,
  matchedCount: number,
  pendingCount: number,
  totalCount: number,
): ProcessingCopy {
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
        nextStep: 'После оплаты передадим заявку поставщику и начнём подготовку к отгрузке.',
        requiresAction: true,
        actionText: 'Проверьте состав предложения и оплатите счёт. Счёт уже доступен для скачивания.',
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

export function getStageState(stageIndex: number, currentIndex: number): StageState {
  if (stageIndex < currentIndex) return 'done';
  if (stageIndex === currentIndex) return 'active';
  return 'future';
}

export function getScenarioView(scenario: ScenarioId): ScenarioView {
  const stageIndex = SCENARIOS.indexOf(scenario);
  const items = getItemsForScenario(scenario);
  const matchedItems = items.filter((item) => item.status === 'matched');
  const pendingItems = items.filter((item) => item.status === 'pending');

  return {
    scenario,
    stageIndex,
    currentStage: STAGES[stageIndex],
    items,
    matchedItems,
    pendingItems,
    matchedCount: matchedItems.length,
    pendingCount: pendingItems.length,
    totalCount: items.length,
    totalKopecks: sumMatchedKopecks(items),
    invoice: getInvoiceForScenario(scenario),
    payment: getPaymentInfo(scenario),
    copy: getProcessingCopy(scenario, matchedItems.length, pendingItems.length, items.length),
  };
}

/**
 * Единственный формат суммы в интерфейсе. Для итоговых сумм используем
 * целые рубли (как в задании: «131 786 ₽»), для цен и сумм позиций —
 * копейки, чтобы не терять точность.
 */
export function formatKopecks(kopecks: number, fractionDigits = 0): string {
  const formatted = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })
    .format(kopecks / 100)
    .replace(/[\u00A0\u202F]/g, ' ');

  return `${formatted} ₽`;
}

export function getPublicInvoiceUrl(file: string): string {
  return `${import.meta.env.BASE_URL}invoices/${file}`;
}
