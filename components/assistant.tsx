"use client";

import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, peek, setData, toApiError, useApi } from "@/lib/api";
import { pageCode, type PageContext } from "@/lib/page-context";
import type { Message, Page } from "@/lib/types";
import { Button, ErrorText, inputClass, Wait } from "./ui";

const MAX = 5000;
/** Сервер принимает код до этой длины. */
const MAX_CODE = 10_000;

export function AssistantChat({ context, prompts }: { context: PageContext; prompts: string[] }) {
  const query = new URLSearchParams(context as Record<string, string>).toString();
  const path = `/api/assistant/messages${query && `?${query}`}`;
  const chat = useApi<Page<Message>>(path);
  const [older, setOlder] = useState<Message[]>([]);
  const [nextPage, setNextPage] = useState(2);
  const [text, setText] = useState("");
  const [sending, setSending] = useState("");
  const [error, setError] = useState("");
  const [clearing, setClearing] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  // Сервер отдаёт новые сообщения первыми. Повторы бывают, если список сдвинулся, пока его листали.
  const messages = [...new Map([...(chat.data?.items ?? []), ...older].map((m) => [m.id, m])).values()].reverse();
  const last = messages.at(-1)?.id;

  useEffect(() => {
    if (last || sending) end.current?.scrollIntoView({ block: "nearest" });
  }, [last, sending]);

  async function send(value: string) {
    const question = value.trim();
    if (!question || sending || question.length > MAX) return;
    setText("");
    setError("");
    setSending(question);
    try {
      const { code = "", error: codeError = "" } = context.taskId ? pageCode() : {};
      const { items } = await api<{ items: Message[] }>("/api/assistant/messages", "POST", { ...context, text: question, code: code.slice(0, MAX_CODE), error: codeError });
      const now = peek<Page<Message>>(path);
      setData(path, { page: 1, pages: 1, ...now, total: (now?.total ?? 0) + items.length, items: [...items].reverse().concat(now?.items ?? []) });
    } catch (err) {
      setText(question);
      setError(toApiError(err).message);
    }
    setSending("");
  }

  async function showOlder() {
    setError("");
    try {
      const { items } = await api<Page<Message>>(`${path}${query ? "&" : "?"}page=${nextPage}`);
      setOlder((list) => [...list, ...items]);
      setNextPage(nextPage + 1);
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  async function clear() {
    setClearing(false);
    setError("");
    try {
      await api(path, "DELETE");
      setOlder([]);
      setNextPage(2);
      setData(path, { items: [], page: 1, pages: 0, total: 0 });
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {!chat.data && <Wait of={chat} />}
        {chat.data && messages.length === 0 && !sending && (
          <div>
            <p className="text-muted">Спросите о теме или попросите подсказку. Готовое решение задачи помощник сразу не показывает. Отвечает Google Gemini, поэтому не пишите личные данные.</p>
            <div className="mt-4 flex flex-col items-start gap-2">
              {prompts.map((p) => (
                <button key={p} type="button" onClick={() => send(p)} className="min-h-11 rounded-md border border-line bg-surface px-3 py-2 text-left text-sm hover:bg-sunken">{p}</button>
              ))}
            </div>
          </div>
        )}
        {messages.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            {messages.length < (chat.data?.total ?? 0) && <Button variant="quiet" onClick={showOlder}>Показать раньше</Button>}
            <Button variant="quiet" className="ml-auto text-muted" disabled={!!sending} onBlur={() => setClearing(false)} onClick={() => (clearing ? clear() : setClearing(true))}>
              {clearing ? "Точно удалить переписку?" : "Очистить чат"}
            </Button>
          </div>
        )}
        {messages.map((m) => (m.author === "user" ? <Mine key={m.id} text={m.text} /> : (
          <div key={m.id} className="max-w-[65ch]">
            <p className="text-sm font-semibold text-accent">PrepAI</p>
            <p className="whitespace-pre-wrap break-words">{m.text}</p>
          </div>
        )))}
        {sending && <><Mine text={sending} /><p className="text-muted">PrepAI печатает…</p></>}
        <div ref={end} />
      </div>
      <form className="border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <ErrorText className="mb-2">{text.length > MAX ? `Вопрос длиннее ${MAX} символов` : error}</ErrorText>
        <div className="flex gap-2">
          <input aria-label="Вопрос помощнику" value={text} onChange={(e) => setText(e.target.value)} placeholder="Напишите вопрос" className={inputClass} />
          <button type="submit" aria-label="Отправить вопрос" disabled={!text.trim() || !!sending || text.length > MAX} className="grid size-11 shrink-0 place-items-center rounded-md bg-accent text-on-accent disabled:opacity-50">
            <SendHorizontal size={18} aria-hidden />
          </button>
        </div>
      </form>
    </div>
  );
}

const Mine = ({ text }: { text: string }) => (
  <p className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-lg bg-accent-soft px-3.5 py-2.5">{text}</p>
);
