import type { ErrorResponse } from './models';

const baseUrl = import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '');
export const apiScope = baseUrl;
const timeoutMs = 8_000;
export const debugStatuses = [400, 404, 409, 422, 500, 503] as const;
export type DebugStatus = (typeof debugStatuses)[number];

type Method = 'GET' | 'POST' | 'DELETE';
export interface DebugSettings {
  delay: number;
  status: DebugStatus | '';
  target: 'all' | 'reads' | 'writes';
}

let debug: DebugSettings = { delay: 0, status: '', target: 'all' };

export function setApiDebug(settings: DebugSettings) {
  debug = settings;
}

export class ApiError extends Error {
  readonly status: number | 'network' | 'timeout';
  readonly body?: ErrorResponse;

  constructor(status: ApiError['status'], body?: ErrorResponse) {
    super(body?.message ?? String(status));
    this.status = status;
    this.body = body;
  }
}

export function isTemporary(error: unknown) {
  return error instanceof ApiError && ['network', 'timeout', 500, 502, 503, 504].includes(error.status);
}

export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Произошла непредвиденная ошибка.';
  if (error.body?.code === 'SCHEDULE_LIMIT_EXCEEDED') return 'В расписание можно добавить до 10 докладов.';
  if (error.body?.code === 'CONFHUB_STORAGE_LIMIT_EXCEEDED') return 'Достигнут лимит хранения на сервере.';
  if (error.body?.code === 'TALK_NOT_FOUND') return 'Доклад больше недоступен.';
  if (error.body?.code === 'SCHEDULE_CONFLICT') return 'Этот доклад пересекается по времени с другим докладом.';
  switch (error.status) {
    case 400: return 'Сервер отклонил некорректные данные.';
    case 404: return 'Запрошенные данные не найдены.';
    case 409: return 'Сервер обнаружил конфликт. Проверьте актуальные данные и повторите действие.';
    case 422: return 'Операция нарушает ограничение сервера.';
    case 500: return 'Внутренняя ошибка сервера.';
    case 503: return 'Сервер временно недоступен.';
    case 'network': return 'Не удалось подключиться к серверу. Проверьте соединение.';
    case 'timeout': return 'Сервер не ответил вовремя.';
    default: return 'Не удалось получить ответ от сервера.';
  }
}

export async function request<T>(path: string, method: Method = 'GET', signal?: AbortSignal): Promise<T> {
  const timer = AbortSignal.timeout(timeoutMs);
  const headers = new Headers({ Accept: 'application/json' });
  if (debug.target === 'all' || (method === 'GET' ? debug.target === 'reads' : debug.target === 'writes')) {
    if (debug.delay) headers.set('X-ConfHub-Debug-Delay-Ms', String(debug.delay));
    if (debug.status) headers.set('X-ConfHub-Debug-Force-Status', String(debug.status));
  }

  try {
    const response = await fetch(`${baseUrl}/${path}`, {
      method, headers, signal: signal ? AbortSignal.any([signal, timer]) : timer,
    });
    if (!response.ok) {
      const body = await response.json().catch(() => undefined) as ErrorResponse | undefined;
      if (timer.aborted) throw new ApiError('timeout');
      throw new ApiError(response.status, body);
    }
    return (response.status === 204 ? undefined : await response.json()) as T;
  } catch (error) {
    if (signal?.aborted || error instanceof ApiError) throw error;
    if (timer.aborted) throw new ApiError('timeout');
    if (error instanceof TypeError) throw new ApiError('network');
    throw error;
  }
}
