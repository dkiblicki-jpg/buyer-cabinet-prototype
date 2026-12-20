import type { DatabaseSync } from 'node:sqlite';
import type { SourceOrder } from '../data/source';
import {
  INVOICE_CREATED_AT,
  PAYMENT_PAID_AT,
  PAYMENT_STATE_BY_SCENARIO,
  REQUEST_CREATED_AT,
  STAGE_DEFINITIONS,
  buildOrderView,
  isInvoiceKind,
  isPaymentState,
  isScenarioId,
} from '../domain/order';
import type {
  InvoiceKind,
  OfferData,
  OrderView,
  PaymentState,
  ScenarioId,
  StoredInvoice,
  StoredOrder,
  StoredOrderItem,
} from '../domain/types';
import { inTransaction } from './database';

interface OrderRow {
  number: string;
  created_at: string;
  currency: string;
  scenario: string;
  updated_at: string;
}

interface PayerRow {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  is_fictional: number;
  note: string;
}

interface ItemRow {
  id: number;
  client_name: string;
  quantity: number;
  unit: string;
  base_supplier_name: string | null;
  base_supplier_sku: string | null;
  base_unit_price_kopecks: number | null;
  base_line_total_kopecks: number | null;
  base_shipping_eta: string | null;
  completion_supplier_name: string | null;
  completion_supplier_sku: string | null;
  completion_unit_price_kopecks: number | null;
  completion_line_total_kopecks: number | null;
  completion_shipping_eta: string | null;
}

interface PaymentRow {
  state: string;
  paid_at: string | null;
}

interface EventRow {
  stage: string;
  occurred_at: string;
}

interface InvoiceRow {
  kind: string;
  number: string;
  created_at: string;
  is_training: number;
}

function readOffer(
  row: ItemRow,
  kind: 'base' | 'completion',
): OfferData | null {
  const supplierName =
    kind === 'base' ? row.base_supplier_name : row.completion_supplier_name;
  const supplierSku =
    kind === 'base' ? row.base_supplier_sku : row.completion_supplier_sku;
  const unitPrice =
    kind === 'base'
      ? row.base_unit_price_kopecks
      : row.completion_unit_price_kopecks;
  const lineTotal =
    kind === 'base'
      ? row.base_line_total_kopecks
      : row.completion_line_total_kopecks;
  const shippingEta =
    kind === 'base' ? row.base_shipping_eta : row.completion_shipping_eta;

  if (
    !supplierName ||
    !supplierSku ||
    unitPrice === null ||
    lineTotal === null ||
    !shippingEta
  ) {
    return null;
  }

  return {
    supplierName,
    supplierSku,
    unitPriceKopecks: Number(unitPrice),
    lineTotalKopecks: Number(lineTotal),
    shippingEta,
  };
}

export class OrderRepository {
  constructor(
    private readonly database: DatabaseSync,
    private readonly source: SourceOrder,
    private readonly demoMode: boolean,
  ) {
    this.ensureSeeded();
  }

  private ensureSeeded(): void {
    const row = this.database
      .prepare('SELECT COUNT(*) AS count FROM orders')
      .get() as unknown as { count: number };

    if (Number(row.count) > 0) return;
    this.seed();
  }

  private seed(): void {
    const now = new Date().toISOString();

    inTransaction(this.database, () => {
      this.database
        .prepare(
          `INSERT INTO orders (number, created_at, currency, scenario, updated_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .run(
          this.source.number,
          REQUEST_CREATED_AT,
          this.source.currency,
          'matching',
          now,
        );

      this.database
        .prepare(
          `INSERT INTO payers
            (order_number, name, inn, kpp, address, email, is_fictional, note)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          this.source.number,
          this.source.payer.name,
          this.source.payer.inn,
          this.source.payer.kpp,
          this.source.payer.address,
          this.source.payer.email,
          this.source.payer.isFictional ? 1 : 0,
          this.source.payer.note,
        );

      const insertItem = this.database.prepare(
        `INSERT INTO order_items
          (order_number, id, client_name, quantity, unit,
           base_supplier_name, base_supplier_sku, base_unit_price_kopecks,
           base_line_total_kopecks, base_shipping_eta,
           completion_supplier_name, completion_supplier_sku,
           completion_unit_price_kopecks, completion_line_total_kopecks,
           completion_shipping_eta)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );

      for (const item of this.source.items) {
        insertItem.run(
          this.source.number,
          item.id,
          item.clientName,
          item.quantity,
          item.unit,
          item.base?.supplierName ?? null,
          item.base?.supplierSku ?? null,
          item.base?.unitPriceKopecks ?? null,
          item.base?.lineTotalKopecks ?? null,
          item.base?.shippingEta ?? null,
          item.completion?.supplierName ?? null,
          item.completion?.supplierSku ?? null,
          item.completion?.unitPriceKopecks ?? null,
          item.completion?.lineTotalKopecks ?? null,
          item.completion?.shippingEta ?? null,
        );
      }

      this.database
        .prepare(
          `INSERT INTO payments (order_number, state, paid_at)
           VALUES (?, ?, ?)`,
        )
        .run(this.source.number, 'preliminary', null);

      const insertEvent = this.database.prepare(
        `INSERT INTO stage_events (order_number, stage, occurred_at)
         VALUES (?, ?, ?)`,
      );
      for (const stage of STAGE_DEFINITIONS.slice(0, 2)) {
        insertEvent.run(this.source.number, stage.id, stage.occurredAt);
      }

      this.insertInvoice('preliminary', INVOICE_CREATED_AT.preliminary);
    });
  }

  private insertInvoice(kind: InvoiceKind, createdAt: string): void {
    this.database
      .prepare(
        `INSERT INTO invoices (order_number, kind, number, created_at, is_training)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(order_number, kind) DO UPDATE SET
           number = excluded.number,
           created_at = excluded.created_at,
           is_training = excluded.is_training`,
      )
      .run(
        this.source.number,
        kind,
        this.source.invoice.number,
        createdAt,
        this.source.invoice.isTraining ? 1 : 0,
      );
  }

  private readStoredOrder(number: string): StoredOrder | null {
    const order = this.database
      .prepare(
        `SELECT number, created_at, currency, scenario, updated_at
         FROM orders WHERE number = ?`,
      )
      .get(number) as unknown as OrderRow | undefined;

    if (!order) return null;
    if (!isScenarioId(order.scenario)) {
      throw new Error(`В БД некорректный сценарий заявки ${number}: ${order.scenario}`);
    }

    const payer = this.database
      .prepare(
        `SELECT name, inn, kpp, address, email, is_fictional, note
         FROM payers WHERE order_number = ?`,
      )
      .get(number) as unknown as PayerRow | undefined;
    if (!payer) throw new Error(`Для заявки ${number} не найдены реквизиты плательщика`);

    const itemRows = this.database
      .prepare(
        `SELECT id, client_name, quantity, unit,
                base_supplier_name, base_supplier_sku, base_unit_price_kopecks,
                base_line_total_kopecks, base_shipping_eta,
                completion_supplier_name, completion_supplier_sku,
                completion_unit_price_kopecks, completion_line_total_kopecks,
                completion_shipping_eta
         FROM order_items WHERE order_number = ? ORDER BY id`,
      )
      .all(number) as unknown as ItemRow[];
    const items: StoredOrderItem[] = itemRows.map((row) => ({
      id: Number(row.id),
      clientName: row.client_name,
      quantity: Number(row.quantity),
      unit: row.unit,
      base: readOffer(row, 'base'),
      completion: readOffer(row, 'completion'),
    }));

    const payment = this.database
      .prepare('SELECT state, paid_at FROM payments WHERE order_number = ?')
      .get(number) as unknown as PaymentRow | undefined;
    if (!payment || !isPaymentState(payment.state)) {
      throw new Error(`Для заявки ${number} не найден корректный статус оплаты`);
    }

    const eventRows = this.database
      .prepare(
        `SELECT stage, occurred_at FROM stage_events
         WHERE order_number = ? ORDER BY occurred_at`,
      )
      .all(number) as unknown as EventRow[];
    const events: Partial<Record<ScenarioId, string>> = {};
    for (const event of eventRows) {
      if (isScenarioId(event.stage)) events[event.stage] = event.occurred_at;
    }

    const invoiceRows = this.database
      .prepare(
        `SELECT kind, number, created_at, is_training FROM invoices
         WHERE order_number = ?`,
      )
      .all(number) as unknown as InvoiceRow[];
    const invoices: StoredInvoice[] = invoiceRows.map((row) => {
      if (!isInvoiceKind(row.kind)) {
        throw new Error(`Неизвестный вид счёта: ${row.kind}`);
      }
      return {
        kind: row.kind,
        number: row.number,
        createdAt: row.created_at,
        isTraining: Boolean(row.is_training),
      };
    });

    return {
      number: order.number,
      createdAt: order.created_at,
      currency: order.currency,
      scenario: order.scenario,
      payer: {
        name: payer.name,
        inn: payer.inn,
        kpp: payer.kpp,
        address: payer.address,
        email: payer.email,
        isFictional: Boolean(payer.is_fictional),
        note: payer.note,
      },
      items,
      payment: {
        state: payment.state,
        paidAt: payment.paid_at,
      },
      events,
      invoices,
      updatedAt: order.updated_at,
    };
  }

  getOrderView(number: string): OrderView | null {
    const stored = this.readStoredOrder(number);
    if (!stored) return null;

    return buildOrderView(stored, { demoMode: this.demoMode });
  }

  setScenario(number: string, scenario: ScenarioId): OrderView | null {
    const current = this.readStoredOrder(number);
    if (!current) return null;
    if (current.scenario === scenario) return this.getOrderView(number);

    const targetIndex = STAGE_DEFINITIONS.findIndex((stage) => stage.id === scenario);
    if (targetIndex < 0) throw new Error(`Неизвестный сценарий: ${scenario}`);
    const paymentState: PaymentState = PAYMENT_STATE_BY_SCENARIO[scenario];
    const paidAt = paymentState === 'paid' ? PAYMENT_PAID_AT : null;

    inTransaction(this.database, () => {
      const now = new Date().toISOString();
      this.database
        .prepare('UPDATE orders SET scenario = ?, updated_at = ? WHERE number = ?')
        .run(scenario, now, number);

      this.database
        .prepare('DELETE FROM stage_events WHERE order_number = ?')
        .run(number);
      const insertEvent = this.database.prepare(
        `INSERT INTO stage_events (order_number, stage, occurred_at)
         VALUES (?, ?, ?)`,
      );
      for (const stage of STAGE_DEFINITIONS.slice(0, targetIndex + 1)) {
        insertEvent.run(number, stage.id, stage.occurredAt);
      }

      this.database
        .prepare(
          `INSERT INTO payments (order_number, state, paid_at)
           VALUES (?, ?, ?)
           ON CONFLICT(order_number) DO UPDATE SET
             state = excluded.state,
             paid_at = excluded.paid_at`,
        )
        .run(number, paymentState, paidAt);

      const preliminaryKind: InvoiceKind = 'preliminary';
      const finalKind: InvoiceKind = 'final';

      if (targetIndex < 1) {
        this.database
          .prepare('DELETE FROM invoices WHERE order_number = ?')
          .run(number);
      } else {
        this.database
          .prepare('INSERT INTO invoices (order_number, kind, number, created_at, is_training) VALUES (?, ?, ?, ?, ?) ON CONFLICT(order_number, kind) DO UPDATE SET number = excluded.number, created_at = excluded.created_at, is_training = excluded.is_training')
          .run(
            number,
            preliminaryKind,
            this.source.invoice.number,
            INVOICE_CREATED_AT.preliminary,
            this.source.invoice.isTraining ? 1 : 0,
          );

        if (targetIndex < 2) {
          this.database
            .prepare(
              "DELETE FROM invoices WHERE order_number = ? AND kind = 'final'",
            )
            .run(number);
        } else {
          this.database
            .prepare('INSERT INTO invoices (order_number, kind, number, created_at, is_training) VALUES (?, ?, ?, ?, ?) ON CONFLICT(order_number, kind) DO UPDATE SET number = excluded.number, created_at = excluded.created_at, is_training = excluded.is_training')
            .run(
              number,
              finalKind,
              this.source.invoice.number,
              INVOICE_CREATED_AT.final,
              this.source.invoice.isTraining ? 1 : 0,
            );
        }
      }
    });

    return this.getOrderView(number);
  }
}
