"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

export const ME = "/api/auth/me";

export class ApiError extends Error {
  status: number;
  /** Ошибки отдельных полей формы. */
  fields: Record<string, string>;
  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const NO_SERVER = "Сервер не отвечает. Проверьте интернет и попробуйте ещё раз";

/** Запрос к серверу. Ошибка всегда приходит как ApiError с текстом для человека. */
export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  // Файлы и запись голоса уходят как есть, остальное как JSON.
  const raw = body instanceof FormData || body instanceof Blob;
  let res: Response;
  let json: { error?: string; fields?: Record<string, string> } | undefined;
  try {
    res = await fetch(path, {
      method,
      cache: "no-store",
      headers: body === undefined || raw ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
    });
    json = res.status === 204 ? undefined : await res.json();
  } catch {
    // Нет сети, сервер выключен или вместо JSON пришла страница ошибки.
    throw new ApiError(NO_SERVER, 0);
  }
  if (res.ok) {
    // Что-то изменилось на сервере: всё загруженное раньше при следующем показе обновится.
    if (method !== "GET") changedAt = performance.now();
    return json as T;
  }
  // Вход закончился: закрытые страницы увидят это и отправят на вход.
  if (res.status === 401 && path !== "/api/auth/login") signIn(null);
  throw new ApiError(json?.error ?? NO_SERVER, res.status, json?.fields);
}

export const toApiError = (err: unknown) =>
  err instanceof ApiError ? err : new ApiError("Что-то пошло не так. Попробуйте ещё раз", 0);

// Загруженные данные живут в памяти вкладки: при возврате на страницу они видны сразу и обновляются в фоне.
// at: когда начался запрос, который принёс эти данные.
type Entry = { data?: unknown; error?: ApiError; loading?: Promise<void>; at?: number };
const FRESH_MS = 15_000;
let changedAt = 0;
const EMPTY: Entry = {};
const entries = new Map<string, Entry>();
const listeners = new Set<() => void>();

function put(path: string, entry: Entry) {
  entries.set(path, entry);
  listeners.forEach((l) => l());
}

export const peek = <T,>(path: string) => entries.get(path)?.data as T | undefined;
/** Записывает новые данные. Ответ запроса, который начался раньше, их не затрёт. */
export const setData = (path: string, data: unknown) => put(path, { data, at: performance.now() });

/** Загружает заново, даже если такой запрос уже идёт: он мог начаться до изменения. */
export function refresh(path: string): Promise<void> {
  const at = performance.now();
  const loading: Promise<void> = api(path).then(
    (data) => { if (entries.get(path)?.loading === loading) put(path, { data, at }); },
    (err) => { if (entries.get(path)?.loading === loading) put(path, { data: entries.get(path)?.data, error: toApiError(err) }); },
  );
  put(path, { data: entries.get(path)?.data, loading, at });
  return loading;
}

/** Загружает, только если данных нет, они старше 15 секунд или с тех пор что-то меняли. */
export function preload(path: string) {
  const entry = entries.get(path);
  const fresh = entry?.at !== undefined && !entry.error && entry.at > changedAt && performance.now() - entry.at < FRESH_MS;
  if (!fresh) void refresh(path);
}

/** Меняет вошедшего человека. Данные прошлого аккаунта из памяти стираются. */
export function signIn(user: unknown) {
  entries.clear();
  setData(ME, { user });
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export type Query<T> = { data?: T; error?: ApiError; retry: () => void };

/** Данные с сервера. path = null: пока ничего не загружать. */
export function useApi<T>(path: string | null): Query<T> {
  const read = () => (path && entries.get(path)) || EMPTY;
  const entry = useSyncExternalStore(subscribe, read, () => EMPTY);
  useEffect(() => {
    if (path) preload(path);
  }, [path]);
  const retry = useCallback(() => { if (path) void refresh(path); }, [path]);
  return { data: entry.data as T | undefined, error: entry.error, retry };
}
