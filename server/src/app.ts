import { existsSync } from 'node:fs';
import path from 'node:path';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import Fastify, {
  type FastifyError,
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
} from 'fastify';
import type { AppConfig } from './config';
import { readSourceOrder } from './data/source';
import { openDatabase } from './db/database';
import { OrderRepository } from './db/orderRepository';
import { isScenarioId } from './domain/order';
import { SCENARIOS, type ApiErrorBody } from './domain/types';
import { renderInvoicePdf } from './services/invoicePdf';

interface OrderParams {
  number: string;
}

interface ScenarioBody {
  scenario: string;
}

function errorBody(
  code: string,
  message: string,
  details?: unknown,
): ApiErrorBody {
  return { error: { code, message, ...(details === undefined ? {} : { details }) } };
}

function notFound(reply: FastifyReply, message: string): FastifyReply {
  return reply.code(404).send(errorBody('ORDER_NOT_FOUND', message));
}

interface BuildAppOptions {
  logger?: boolean;
}

export async function buildApp(
  config: AppConfig,
  options: BuildAppOptions = {},
): Promise<FastifyInstance> {
  const sourceOrder = readSourceOrder(config.sourceOrderPath);
  const database = openDatabase(config.databasePath);
  const repository = new OrderRepository(database, sourceOrder, config.demoMode);

  const app = Fastify({
    logger: options.logger ?? true,
    bodyLimit: 16 * 1024,
  });

  app.addHook('onClose', async () => {
    database.close();
  });

  app.addHook('onSend', async (request, reply, payload) => {
    if (request.url.startsWith('/api/')) {
      reply.header('Cache-Control', 'no-store');
    }
    return payload;
  });

  await app.register(cors, {
    origin: config.corsOrigin,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept'],
    credentials: false,
  });

  app.get('/api/health', async () => ({
    status: 'ok',
    service: 'buyer-cabinet-api',
    now: new Date().toISOString(),
  }));

  app.get<{ Params: OrderParams }>(
    '/api/orders/:number',
    {
      schema: {
        params: {
          type: 'object',
          required: ['number'],
          properties: { number: { type: 'string', pattern: '^[0-9]+$' } },
        },
      },
    },
    async (request, reply) => {
      const view = repository.getOrderView(request.params.number);
      if (!view) {
        return notFound(
          reply,
          `Заявка № ${request.params.number} не найдена`,
        );
      }
      return view;
    },
  );

  app.post<{ Params: OrderParams; Body: ScenarioBody }>(
    '/api/orders/:number/scenario',
    {
      schema: {
        params: {
          type: 'object',
          required: ['number'],
          properties: { number: { type: 'string', pattern: '^[0-9]+$' } },
        },
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['scenario'],
          properties: {
            scenario: { type: 'string', enum: [...SCENARIOS] },
          },
        },
      },
    },
    async (request, reply) => {
      if (!config.demoMode) {
        return reply
          .code(403)
          .send(
            errorBody(
              'DEMO_DISABLED',
              'Переключение демо-сценариев отключено на этом сервере',
            ),
          );
      }

      if (!isScenarioId(request.body.scenario)) {
        return reply
          .code(400)
          .send(errorBody('INVALID_SCENARIO', 'Неизвестный сценарий обработки'));
      }

      const view = repository.setScenario(
        request.params.number,
        request.body.scenario,
      );
      if (!view) {
        return notFound(
          reply,
          `Заявка № ${request.params.number} не найдена`,
        );
      }
      return view;
    },
  );

  app.get<{ Params: OrderParams }>(
    '/api/orders/:number/invoice',
    {
      schema: {
        params: {
          type: 'object',
          required: ['number'],
          properties: { number: { type: 'string', pattern: '^[0-9]+$' } },
        },
      },
    },
    async (request, reply) => {
      const view = repository.getOrderView(request.params.number);
      if (!view) {
        return notFound(reply, `Заявка № ${request.params.number} не найдена`);
      }
      if (!view.invoice) {
        return reply
          .code(404)
          .send(
            errorBody(
              'INVOICE_NOT_FOUND',
              'Для текущего этапа счёт ещё не сформирован',
            ),
          );
      }

      const pdf = await renderInvoicePdf(view, config.fontsDir);

      return reply
        .header('Content-Type', 'application/pdf')
        .header(
          'Content-Disposition',
          `attachment; filename="${view.invoice.downloadName}"`,
        )
        .header('Content-Length', String(pdf.byteLength))
        .send(pdf);
    },
  );

  app.setNotFoundHandler((request, reply) => {
    if (request.url.startsWith('/api/')) {
      return reply
        .code(404)
        .send(errorBody('NOT_FOUND', 'Маршрут API не найден'));
    }
    return reply
      .code(404)
      .type('text/plain; charset=utf-8')
      .send('Страница не найдена');
  });

  app.setErrorHandler(
    (error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
      if (error.validation) {
        return reply
          .code(400)
          .send(
            errorBody(
              'VALIDATION_ERROR',
              'Некорректный запрос',
              error.validation,
            ),
          );
      }

      if (error.statusCode === 400) {
        return reply.code(400).send(errorBody('BAD_REQUEST', error.message));
      }

      request.log.error({ err: error }, 'Необработанная ошибка API');
      return reply
        .code(500)
        .send(
          errorBody(
            'INTERNAL_ERROR',
            'Внутренняя ошибка сервера',
          ),
        );
    },
  );

  const indexFile = path.join(config.frontendDistDir, 'index.html');
  if (config.serveFrontend && existsSync(indexFile)) {
    await app.register(fastifyStatic, {
      root: config.frontendDistDir,
      prefix: '/',
      index: 'index.html',
    });
  } else {
    app.log.info(
      'Собранный фронтенд не найден: сервер работает только как API',
    );
  }

  return app;
}
