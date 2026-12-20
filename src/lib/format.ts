import type { OrderItem } from '../api/types';

export function formatKopecks(kopecks: number, fractionDigits = 0): string {
  const formatted = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })
    .format(kopecks / 100)
    .replace(/[\u00A0\u202F]/g, ' ');

  return `${formatted} ₽`;
}

export function normalizeSearch(value: string): string {
  return value
    .toLocaleLowerCase('ru-RU')
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ')
    .trim();
}

export function filterOrderItems(
  items: readonly OrderItem[],
  query: string,
): OrderItem[] {
  const needle = normalizeSearch(query);
  if (!needle) return [...items];

  return items.filter((item) => {
    const haystack = normalizeSearch(
      [
        item.id,
        `позиция ${item.id}`,
        item.clientName,
        item.supplierName ?? '',
        item.supplierSku ?? '',
        item.shippingEta ?? '',
      ].join(' '),
    );

    return haystack.includes(needle);
  });
}
