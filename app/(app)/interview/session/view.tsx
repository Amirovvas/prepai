"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bar, Button, ButtonLink, Empty, ErrorText, inputClass, Panel, Wait } from "@/components/ui";
import { VoiceButton } from "@/components/voice-button";
import { api, refresh, setData, toApiError, useApi } from "@/lib/api";
import { useDraft } from "@/lib/drafts";
import type { Interview } from "@/lib/types";
import { useOnLeave } from "@/lib/use-on-leave";

const MAX = 5000;
const CURRENT = "/api/interviews/current";

export function SessionView() {
  const router = useRouter();
  const current = useApi<{ interview: Interview | null }>(CURRENT);
  const [finished, setFinished] = useState(false);
  useOnLeave(() => setFinished(false));
  if (finished) return <p className="text-muted" role="status">Открываем отчёт…</p>;
  if (!current.data) return <Wait of={current} />;
  const iv = current.data.interview;
  if (!iv) {
    return <Panel><Empty title="Сейчас нет начатого интервью" text="Выберите роль и формат, это займёт минуту."><ButtonLink href="/interview">Настроить интервью</ButtonLink></Empty></Panel>;
  }

  return <Session key={iv.id} iv={iv} onFinish={(done) => {
    setFinished(true);
    setData(`/api/interviews/${done.id}`, { interview: done });
    setData(CURRENT, { interview: null });
    router.push(`/interview/report?id=${done.id}`);
  }} />;
}

function Session({ iv, onFinish }: { iv: Interview; onFinish: (done: Interview) => void }) {
  const [draft, saveDraft, clearDraft, appendDraft] = useDraft(`interview:${iv.id}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const [speaking, setSpeaking] = useState(false);
  const text = draft ?? "";

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [iv.step, busy]);

  async function send() {
    if (busy || speaking || !text.trim() || text.length > MAX) return;
    setBusy(true);
    setError("");
    try {
      const { interview: next } = await api<{ interview: Interview }>(`/api/interviews/${iv.id}/answers`, "POST", { step: iv.step, text });
      clearDraft();
      if (next.completedAt) return onFinish(next);
      setData(CURRENT, { interview: next });
    } catch (err) {
      const problem = toApiError(err);
      setError(problem.message);
      // Ответ уже принят в другой вкладке или интервью заменено новым: показываем, что есть на самом деле.
      if (problem.status === 409 || problem.status === 404) await refresh(CURRENT);
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl font-semibold">{iv.role}</h1>
          <p className="text-sm tabular-nums text-muted">Вопрос {iv.question} из {iv.questions}</p>
        </div>
        <Bar value={Math.round(((iv.question - 1) / iv.questions) * 100)} label="Пройдено вопросов" />
      </div>
      <div className="space-y-6" aria-live="polite">
        {iv.items.map((x, i) => (
          <div key={i} className="space-y-4">
            {([["ai", x.prompt], ["me", x.answer], ["ai", x.followUp], ["me", x.followAnswer]] as const).map(([from, t], j) =>
              !t ? null : from === "ai" ? (
                <div key={j} className="max-w-[60ch]"><p className="text-sm font-semibold text-accent">PrepAI</p><p className="text-lg leading-relaxed">{t}</p></div>
              ) : (
                <p key={j} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-lg bg-accent-soft px-4 py-3">{t}</p>
              ),
            )}
          </div>
        ))}
        {busy && <p className="text-muted">PrepAI читает ответ…</p>}
      </div>
      <form className="mt-8 border-t border-line pt-5" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <label htmlFor="reply" className="mb-1.5 block text-sm font-medium">Ваш ответ</label>
        <textarea id="reply" rows={5} disabled={busy} value={text} onChange={(e) => saveDraft(e.target.value)} aria-invalid={text.length > MAX} className={inputClass} />
        {text.length > MAX && <p role="alert" className="mt-1.5 text-sm text-bad">Ответ длиннее {MAX} символов. Сократите его на {text.length - MAX}.</p>}
        <VoiceButton disabled={busy} onText={appendDraft} onBusy={setSpeaking} />
        <ErrorText className="mt-1.5">{error}</ErrorText>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy || speaking || !text.trim() || text.length > MAX}>Ответить</Button>
          <ButtonLink href="/interview" variant="quiet">Прерваться и продолжить позже</ButtonLink>
        </div>
      </form>
      <div ref={end} />
    </div>
  );
}
