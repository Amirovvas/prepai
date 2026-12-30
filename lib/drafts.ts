"use client";

import { useSyncExternalStore } from "react";
import { useUser } from "./user";

// Черновики остаются в браузере, пока текст не отправлен. У каждого аккаунта они свои.
const KEY = "prepai.drafts.v1";
type Drafts = Record<string, string>;
let cache: Drafts | null = null;
const listeners = new Set<() => void>();

function read(): Drafts {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Drafts;
  } catch {
    cache = {};
  }
  return cache;
}

function change(next: Drafts) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Хранилище недоступно или заполнено: черновики живут до перезагрузки.
  }
  listeners.forEach((l) => l());
}

const without = (drop: (key: string) => boolean) =>
  change(Object.fromEntries(Object.entries(read()).filter(([k]) => !drop(k))));

export const dropDrafts = (userId: string) => without((k) => k.startsWith(`${userId}/`));

function subscribe(l: () => void) {
  const fromOtherTab = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    cache = null;
    l();
  };
  listeners.add(l);
  window.addEventListener("storage", fromOtherTab);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", fromOtherTab);
  };
}

/** Черновик и функции: сохранить, удалить, дописать в конец. */
export function useDraft(name: string) {
  const key = `${useUser().id}/${name}`;
  const text = useSyncExternalStore(subscribe, () => read()[key], () => undefined);
  const save = (value: string) => change({ ...read(), [key]: value });
  const append = (value: string) => save([read()[key]?.trimEnd(), value].filter(Boolean).join(" "));
  return [text, save, () => without((k) => k === key), append] as const;
}
