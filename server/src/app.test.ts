import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { ROOT_DIR, type AppConfig } from './config';
import type { OrderView } from './domain/types';

const apps: FastifyInstance[] = [];
const tempDirs: string[] = [];

function testConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    host: '127.0.0.1',
    port: 8787,
    databasePath: ':memory:',
    sourceOrderPath: path.join(ROOT_DIR, 'materials', 'order.json'),
    fontsDir: path.join(ROOT_DIR, 'scripts', 'fonts'),
    frontendDistDir: path.join(ROOT_DIR, 'dist'),
    demoMode: true,
    serveFrontend: false,
    corsOrigin: '*',
    ...overrides,
  };
}

async function createApp(overrides: Partial<AppConfig> = {}) {
  const app = await buildApp(testConfig(overrides), { logger: false });
  apps.push(app);
  return app;
}

function createTempDatabase(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'buyer-cabinet-'));
  tempDirs.push(dir);
  return path.join(dir, 'cabinet.sqlite');
}

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('API заявки', () => {
  it('отдаёт базовый сценарий с 9 подобранными позициями и итогом 131 786 ₽', async () => {
    const app = await createApp();
    const response = await app.inject({ method: 'GET', url: '/api/orders/853933' });
    const view = response.json() as OrderView;

    expect(response.statusCode).toBe(200);
    expect(view.scenario).toBe('matching');
    expect(view.summary.matchedCount).toBe(9);
    expect(view.summary.pendingCount).toBe(1);
    expect(view.summary.totalKopecks).toBe(13_178_600);
    expect(view.summary.amountText).toBe('131 786 ₽');
    expect(view.invoice).toMatchObject({
      kind: 'preliminary',
      number: 'DEMO-853933',
    });
    expect(view.payment.state).toBe('preliminary');
    expect(view.processing.requiresAction).toBe(false);
    expect(view.summary.itemsNote).toContain(
      'Позиция 10 пока не оценена и не входит в предварительный счёт',
    );
    expect(view.summary.itemsNote).toContain('итог и счёт будут пересчитаны');
    expect(view.stage.current.label).toBe('Подбираем товары');
    expect(view.stage.stages.map((stage) => stage.state)).toEqual([
      'done',
      'active',
      'future',
      'future',
    ]);
  });

  it('показывает исходную и предложенную позиции, а у ожидающей нет цены', async () => {
    const app = await createApp();
    const response = await app.inject({ method: 'GET', url: '/api/orders/853933' });
    const view = response.json() as OrderView;

    expect(view.items[0]).toMatchObject({
      clientName: 'Труба НПВХ для наружной канализации SN4 Ду110, 3 м',
      supplierName: 'Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм',
      supplierSku: 'DEMO-001',
      quantity: 8,
      unit: 'шт.',
      unitPriceKopecks: 203_800,
      lineTotalKopecks: 1_630_400,
      shippingEta: '2-3 рабочих дня после оплаты',
      status: 'matched',
    });

    expect(view.items[9]).toMatchObject({
      id: 10,
      clientName: 'Тройник DN160/110 45°',
      status: 'pending',
      supplierName: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
    });
    expect(view.items[9].quantity).toBe(4);
  });

  it('скачивает предварительный счёт как настоящий PDF', async () => {
    const app = await createApp();
    const response = await app.inject({
      method: 'GET',
      url: '/api/orders/853933/invoice',
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('application/pdf');
    expect(response.headers['content-disposition']).toContain(
      'predvaritelnyy-schet-DEMO-853933.pdf',
    );
    expect(response.rawPayload.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(response.rawPayload.byteLength).toBeGreaterThan(50_000);
  });

  it('переводит заявку в «Предложение готово»: 10 позиций, 136 546 ₽, финальный счёт', async () => {
    const app = await createApp();
    const response = await app.inject({
      method: 'POST',
      url: '/api/orders/853933/scenario',
      payload: { scenario: 'proposal' },
    });
    const view = response.json() as OrderView;

    expect(response.statusCode).toBe(200);
    expect(view.scenario).toBe('proposal');
    expect(view.summary.matchedCount).toBe(10);
    expect(view.summary.pendingCount).toBe(0);
    expect(view.summary.totalKopecks).toBe(13_654_600);
    expect(view.summary.amountText).toBe('136 546 ₽');
    expect(view.processing.requiresAction).toBe(true);
    expect(view.invoice).toMatchObject({ kind: 'final' });
    expect(view.payment.state).toBe('awaiting_payment');
    expect(view.items[9]).toMatchObject({
      supplierName: 'Тройник ПВХ для наружной канализации DN160/110, 45°',
      supplierSku: 'DEMO-010',
      unitPriceKopecks: 119_000,
      lineTotalKopecks: 476_000,
      status: 'matched',
    });

    const persisted = await app.inject({
      method: 'GET',
      url: '/api/orders/853933',
    });
    expect((persisted.json() as OrderView).scenario).toBe('proposal');

    const invoice = await app.inject({
      method: 'GET',
      url: '/api/orders/853933/invoice',
    });
    expect(invoice.statusCode).toBe(200);
    expect(invoice.headers['content-disposition']).toContain(
      'schet-DEMO-853933.pdf',
    );
    expect(invoice.rawPayload.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });

  it('в начале подбора итог не рассчитан, счёт недоступен', async () => {
    const app = await createApp();
    const response = await app.inject({
      method: 'POST',
      url: '/api/orders/853933/scenario',
      payload: { scenario: 'received' },
    });
    const view = response.json() as OrderView;

    expect(response.statusCode).toBe(200);
    expect(view.summary.matchedCount).toBe(0);
    expect(view.summary.pendingCount).toBe(10);
    expect(view.summary.amountText).toBe('Пока не рассчитан');
    expect(view.invoice).toBeNull();
    expect(view.payment.state).toBe('not_issued');
    expect(view.processing.requiresAction).toBe(false);

    const invoice = await app.inject({
      method: 'GET',
      url: '/api/orders/853933/invoice',
    });
    expect(invoice.statusCode).toBe(404);
    expect(invoice.json()).toMatchObject({
      error: { code: 'INVOICE_NOT_FOUND' },
    });
  });

  it('в сценарии «Передано поставщику» оплата уже получена', async () => {
    const app = await createApp();
    const response = await app.inject({
      method: 'POST',
      url: '/api/orders/853933/scenario',
      payload: { scenario: 'in_progress' },
    });
    const view = response.json() as OrderView;

    expect(view.payment.state).toBe('paid');
    expect(view.payment.paidAtLabel).toBe('20 дек, 14:10');
    expect(view.stage.stages.map((stage) => stage.state)).toEqual([
      'done',
      'done',
      'done',
      'active',
    ]);
    expect(view.processing.requiresAction).toBe(false);
  });

  it('отклоняет неизвестный сценарий и неизвестную заявку', async () => {
    const app = await createApp();

    const invalid = await app.inject({
      method: 'POST',
      url: '/api/orders/853933/scenario',
      payload: { scenario: 'shipped' },
    });
    expect(invalid.statusCode).toBe(400);
    expect(invalid.json()).toHaveProperty('error.code');

    const unknown = await app.inject({
      method: 'GET',
      url: '/api/orders/000000',
    });
    expect(unknown.statusCode).toBe(404);
    expect(unknown.json()).toMatchObject({
      error: { code: 'ORDER_NOT_FOUND' },
    });
  });

  it('не меняет сценарий, если демо-режим выключен', async () => {
    const app = await createApp({ demoMode: false });

    const response = await app.inject({
      method: 'POST',
      url: '/api/orders/853933/scenario',
      payload: { scenario: 'proposal' },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({
      error: { code: 'DEMO_DISABLED' },
    });

    const current = await app.inject({
      method: 'GET',
      url: '/api/orders/853933',
    });
    expect((current.json() as OrderView).scenario).toBe('matching');
  });

  it('сохраняет сценарий в SQLite между перезапусками сервера', async () => {
    const databasePath = createTempDatabase();
    const first = await createApp({ databasePath });
    await first.inject({
      method: 'POST',
      url: '/api/orders/853933/scenario',
      payload: { scenario: 'proposal' },
    });
    await first.close();
    apps.splice(apps.indexOf(first), 1);

    const second = await createApp({ databasePath });
    const response = await second.inject({
      method: 'GET',
      url: '/api/orders/853933',
    });
    const view = response.json() as OrderView;

    expect(view.scenario).toBe('proposal');
    expect(view.summary.amountText).toBe('136 546 ₽');
    expect(view.invoice?.kind).toBe('final');
  });

  it('отдаёт health-check', async () => {
    const app = await createApp();
    const response = await app.inject({ method: 'GET', url: '/api/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      status: 'ok',
      service: 'buyer-cabinet-api',
    });
  });
});
