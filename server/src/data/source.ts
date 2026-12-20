import { readFileSync } from 'node:fs';
import type { OfferData, Payer, StoredOrderItem } from '../domain/types';
import { COMPLETION_ITEM_ID, COMPLETION_OFFER } from '../domain/order';

export interface SourceOrder {
  number: string;
  currency: string;
  payer: Payer;
  invoice: {
    number: string;
    isTraining: boolean;
    note: string;
  };
  items: StoredOrderItem[];
  sourceTotalKopecks: number;
}

interface RawSourceItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: 'matched' | 'pending';
}

interface RawSourceOrder {
  number: string;
  currency: string;
  totalKopecks: number;
  payer: Payer;
  invoice: {
    number: string;
    isTraining: boolean;
    note: string;
  };
  items: RawSourceItem[];
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Некорректные исходные данные: ${message}`);
}

function toOffer(item: RawSourceItem): OfferData | null {
  if (
    item.status !== 'matched' ||
    !item.supplierName ||
    !item.supplierSku ||
    item.unitPriceKopecks === null ||
    item.lineTotalKopecks === null ||
    !item.shippingEta
  ) {
    return null;
  }

  return {
    supplierName: item.supplierName,
    supplierSku: item.supplierSku,
    unitPriceKopecks: item.unitPriceKopecks,
    lineTotalKopecks: item.lineTotalKopecks,
    shippingEta: item.shippingEta,
  };
}

/**
 * Читает исходную заявку из материалов задания. В БД попадают только
 * проверенные поля, а учебное продолжение для 10-й позиции добавляется
 * отдельно и никогда не перезаписывает исходные 9 позиций.
 */
export function readSourceOrder(sourcePath: string): SourceOrder {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(sourcePath, 'utf8'));
  } catch (error) {
    throw new Error(
      `Не удалось прочитать исходные данные ${sourcePath}: ${(error as Error).message}`,
    );
  }

  const raw = parsed as RawSourceOrder;
  assert(raw && typeof raw === 'object', 'ожидается объект');
  assert(typeof raw.number === 'string' && raw.number.length > 0, 'нет номера заявки');
  assert(Array.isArray(raw.items) && raw.items.length > 0, 'нет позиций заявки');
  assert(raw.payer && typeof raw.payer.name === 'string', 'нет реквизитов плательщика');
  assert(raw.invoice && typeof raw.invoice.number === 'string', 'нет номера счёта');
  assert(typeof raw.totalKopecks === 'number', 'нет исходного итога');

  const items: StoredOrderItem[] = raw.items.map((item) => ({
    id: item.id,
    clientName: item.clientName,
    quantity: item.quantity,
    unit: item.unit,
    base: toOffer(item),
    completion:
      item.id === COMPLETION_ITEM_ID && item.status === 'pending'
        ? COMPLETION_OFFER
        : null,
  }));

  const calculatedTotal = items.reduce(
    (sum, item) => sum + (item.base?.lineTotalKopecks ?? 0),
    0,
  );
  assert(
    calculatedTotal === raw.totalKopecks,
    `итог по подобранным позициям не сходится: ${calculatedTotal} !== ${raw.totalKopecks}`,
  );

  return {
    number: raw.number,
    currency: raw.currency || 'RUB',
    payer: raw.payer,
    invoice: {
      number: raw.invoice.number,
      isTraining: raw.invoice.isTraining,
      note: raw.invoice.note,
    },
    items,
    sourceTotalKopecks: raw.totalKopecks,
  };
}
