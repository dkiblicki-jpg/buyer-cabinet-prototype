/**
 * Учебные данные заявки № 853933.
 *
 * Позиции 1–10 и реквизиты перенесены из приложенных материалов
 * (`order.json` / `positions.csv`) без изменения значений. Позиция 10
 * остаётся «ожидает подбора» в базовом сценарии. Для демонстрации
 * следующих состояний в `DEMO_ITEM_10_OFFER` добавлено учебное
 * предложение поставщика — оно используется только в сценариях, где
 * все десять позиций уже подобраны.
 */

export type ItemStatus = 'matched' | 'pending';

export interface Payer {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
  note: string;
}

export interface BaseOrderItem {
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

export interface MatchedItemOffer {
  supplierName: string;
  supplierSku: string;
  unitPriceKopecks: number;
  lineTotalKopecks: number;
  shippingEta: string;
}

export const REQUEST = {
  number: '853933',
  createdAt: '2026-12-19T09:40:00+03:00',
  createdAtLabel: '19 декабря 2026',
  currency: 'RUB',
  /** Итог по 9 подобранным позициям из исходных материалов. */
  sourceTotalKopecks: 13_178_600,
  processingNote:
    'Девять позиций подобраны, одна ожидает подбора. Статусы и их представление покупателю продумайте самостоятельно.',
} as const;

export const PAYER: Payer = {
  name: 'ООО Учебный покупатель',
  inn: '0000000000',
  kpp: '000000000',
  address: 'Учебный адрес, дом 0',
  email: 'buyer@example.com',
  isFictional: true,
  note: 'Вымышленные учебные реквизиты. Не для реальных платежей.',
};

export const BASE_ITEMS: BaseOrderItem[] = [
  {
    id: 1,
    clientName: 'Труба НПВХ для наружной канализации SN4 Ду110, 3 м',
    supplierName: 'Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм',
    supplierSku: 'DEMO-001',
    quantity: 8,
    unit: 'шт.',
    unitPriceKopecks: 203_800,
    lineTotalKopecks: 1_630_400,
    shippingEta: '2-3 рабочих дня после оплаты',
    status: 'matched',
  },
  {
    id: 2,
    clientName: 'Труба НПВХ SN4 Ду110, 2 м',
    supplierName: 'Труба ПВХ для наружной канализации DN110 SN4, 2000 мм',
    supplierSku: 'DEMO-002',
    quantity: 32,
    unit: 'шт.',
    unitPriceKopecks: 90_500,
    lineTotalKopecks: 2_896_000,
    shippingEta: '2-3 рабочих дня после оплаты',
    status: 'matched',
  },
  {
    id: 3,
    clientName: 'Отвод DN110 45°',
    supplierName: 'Отвод ПВХ для наружной канализации DN110, 45°',
    supplierSku: 'DEMO-003',
    quantity: 12,
    unit: 'шт.',
    unitPriceKopecks: 41_000,
    lineTotalKopecks: 492_000,
    shippingEta: '2-3 рабочих дня после оплаты',
    status: 'matched',
  },
  {
    id: 4,
    clientName: 'Отвод DN110 87°',
    supplierName: 'Отвод ПВХ для наружной канализации DN110, 87°',
    supplierSku: 'DEMO-004',
    quantity: 10,
    unit: 'шт.',
    unitPriceKopecks: 45_500,
    lineTotalKopecks: 455_000,
    shippingEta: '2-3 рабочих дня после оплаты',
    status: 'matched',
  },
  {
    id: 5,
    clientName: 'Тройник DN110 45°',
    supplierName: 'Тройник ПВХ для наружной канализации DN110, 45°',
    supplierSku: 'DEMO-005',
    quantity: 6,
    unit: 'шт.',
    unitPriceKopecks: 98_000,
    lineTotalKopecks: 588_000,
    shippingEta: '2-3 рабочих дня после оплаты',
    status: 'matched',
  },
  {
    id: 6,
    clientName: 'Муфта DN110',
    supplierName: 'Муфта ПВХ соединительная для наружной канализации DN110',
    supplierSku: 'DEMO-006',
    quantity: 14,
    unit: 'шт.',
    unitPriceKopecks: 26_500,
    lineTotalKopecks: 371_000,
    shippingEta: '2-3 рабочих дня после оплаты',
    status: 'matched',
  },
  {
    id: 7,
    clientName: 'Заглушка DN110',
    supplierName: 'Заглушка ПВХ для наружной канализации DN110',
    supplierSku: 'DEMO-007',
    quantity: 8,
    unit: 'шт.',
    unitPriceKopecks: 19_000,
    lineTotalKopecks: 152_000,
    shippingEta: '2-3 рабочих дня после оплаты',
    status: 'matched',
  },
  {
    id: 8,
    clientName: 'Труба DN160, 3 м',
    supplierName: 'Труба ПВХ для наружной канализации DN160 SN4, 3000 мм',
    supplierSku: 'DEMO-008',
    quantity: 10,
    unit: 'шт.',
    unitPriceKopecks: 487_000,
    lineTotalKopecks: 4_870_000,
    shippingEta: '5-7 рабочих дней после оплаты',
    status: 'matched',
  },
  {
    id: 9,
    clientName: 'Клапан обратный DN110',
    supplierName: 'Клапан обратный канализационный DN110',
    supplierSku: 'DEMO-009',
    quantity: 2,
    unit: 'шт.',
    unitPriceKopecks: 862_100,
    lineTotalKopecks: 1_724_200,
    shippingEta: '5-7 рабочих дней после оплаты',
    status: 'matched',
  },
  {
    id: 10,
    clientName: 'Тройник DN160/110 45°',
    supplierName: null,
    supplierSku: null,
    quantity: 4,
    unit: 'шт.',
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: 'pending',
  },
];

/**
 * Учебное продолжение для сценария «Предложение готово»: та же позиция 10,
 * но уже с предложением поставщика. Не входит в исходный итог 131 786 ₽.
 */
export const DEMO_ITEM_10_OFFER: MatchedItemOffer = {
  supplierName: 'Тройник ПВХ для наружной канализации DN160/110, 45°',
  supplierSku: 'DEMO-010',
  unitPriceKopecks: 119_000,
  lineTotalKopecks: 476_000,
  shippingEta: '5-7 рабочих дней после оплаты',
};

export const INVOICE = {
  number: 'DEMO-853933',
  preliminary: {
    file: 'preliminary-invoice-853933.pdf',
    downloadName: 'predvaritelnyy-schet-DEMO-853933.pdf',
    title: 'Предварительный счёт',
  },
  final: {
    file: 'invoice-853933.pdf',
    downloadName: 'schet-DEMO-853933.pdf',
    title: 'Счёт',
  },
  note: 'Учебный счёт. Не для реальных платежей.',
  isTraining: true,
} as const;

export const COMPANY = {
  name: 'ООО «Учебный поставщик»',
  productName: 'Учебный поставщик',
  cabinetName: 'Кабинет покупателя',
} as const;
