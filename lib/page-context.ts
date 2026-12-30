"use client";

import { useEffect, useSyncExternalStore } from "react";

/** Что человек сейчас видит. По этому помощник выбирает чат: у задачи, вопроса и разбора резюме он свой. */
export type PageContext = { taskId?: string; questionId?: string; resumeId?: string };

const NONE: PageContext = {};
let current = NONE;
/** Код и ошибка меняются на каждое нажатие, поэтому читаются только в момент отправки вопроса. */
let extra: { code?: string; error?: string } = {};
const listeners = new Set<() => void>();

function set(next: PageContext) {
  current = next;
  listeners.forEach((l) => l());
}

export function useSetPageContext(kind: keyof PageContext, id: string | undefined) {
  useEffect(() => {
    if (!id) return;
    set({ [kind]: id });
    return () => set(NONE);
  }, [kind, id]);
}

export function useSetPageCode(code: string, error: string | undefined) {
  useEffect(() => {
    extra = { code, error };
    return () => { extra = {}; };
  }, [code, error]);
}

export const pageCode = () => extra;

export const usePageContext = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => current, () => NONE);
