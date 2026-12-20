import type {
  ApiErrorBody,
  OrderView,
  ScenarioId,
} from './types';

export const ORDER_NUMBER = '853933';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || '/api'
).replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

function orderUrl(path: string, orderNumber = ORDER_NUMBER): string {
  return `${API_BASE_URL}/orders/${encodeURIComponent(orderNumber)}${path}`;
}

export function invoiceDownloadUrl(orderNumber = ORDER_NUMBER): string {
  return orderUrl('/invoice', orderNumber);
}

async function request<T>(input: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(input, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Не удалось связаться с сервером. Проверьте подключение и повторите попытку.',
    );
  }

  if (!response.ok) {
    let message = `Сервер ответил ошибкой ${response.status}`;
    let code = 'HTTP_ERROR';

    try {
      const body = (await response.json()) as ApiErrorBody;
      if (body.error?.message) message = body.error.message;
      if (body.error?.code) code = body.error.code;
    } catch {
      // Если ответ не JSON, оставляем общее сообщение.
    }

    throw new ApiError(response.status, code, message);
  }

  return (await response.json()) as T;
}

export async function fetchOrderView(): Promise<OrderView> {
  return request<OrderView>(orderUrl(''));
}

export async function setOrderScenario(scenario: ScenarioId): Promise<OrderView> {
  return request<OrderView>(orderUrl('/scenario'), {
    method: 'POST',
    body: JSON.stringify({ scenario }),
  });
}
