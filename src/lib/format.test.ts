import { describe, expect, it } from 'vitest';
import type { OrderItem } from '../api/types';
import { filterOrderItems, formatKopecks, normalizeSearch } from './format';

const items: OrderItem[] = [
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

describe('formatKopecks', () => {
  it('форматирует целые рубли с пробелами и знаком рубля', () => {
    expect(formatKopecks(13_178_600)).toBe('131 786 ₽');
    expect(formatKopecks(0)).toBe('0 ₽');
  });

  it('форматирует цены с копейками', () => {
    expect(formatKopecks(203_800, 2)).toBe('2 038,00 ₽');
    expect(formatKopecks(476_000, 2)).toBe('4 760,00 ₽');
  });
});

describe('поиск по позициям', () => {
  it('нормализует регистр, ё и лишние пробелы', () => {
    expect(normalizeSearch('  Тройник   Ёмкость  ')).toBe('тройник емкость');
  });

  it('ищет по исходному и предложенному названию, артикулу и номеру', () => {
    expect(filterOrderItems(items, 'sinikon').map((item) => item.id)).toEqual([1]);
    expect(filterOrderItems(items, 'DEMO-005').map((item) => item.id)).toEqual([5]);
    expect(filterOrderItems(items, 'тройник').map((item) => item.id)).toEqual([5, 10]);
    expect(filterOrderItems(items, 'позиция 10').map((item) => item.id)).toEqual([10]);
  });

  it('возвращает пустой массив, если ничего не найдено', () => {
    expect(filterOrderItems(items, 'несуществующий товар')).toEqual([]);
  });

  it('без запроса возвращает все позиции', () => {
    expect(filterOrderItems(items, '   ')).toHaveLength(3);
  });
});
