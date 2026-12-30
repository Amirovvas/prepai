"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, ButtonLink, Empty, ErrorText, Field, inputClass, List, Panel, Wait } from "@/components/ui";
import { VoiceButton } from "@/components/voice-button";
import { api, refresh, toApiError, useApi } from "@/lib/api";
import { useDraft } from "@/lib/drafts";
import { useSetPageContext } from "@/lib/page-context";
import { MIN_SCORES, skillName } from "@/lib/skills";
import type { Answer, Progress, Question } from "@/lib/types";

const MAX = 5000;
const verdict = (score: number) =>
  score <= 3 ? "Плохое понимание"
  : score <= 5 ? "Частичное понимание"
  : score <= 7 ? "Хорошее понимание"
  : score <= 9 ? "Очень хорошее понимание"
  : "Полный и точный ответ";

export function TopicView({ topic }: { topic: string }) {
  const nextPath = `/api/questions/next?topic=${topic}`;
  const next = useApi<Question>(nextPath);
  const stat = useApi<Progress>("/api/progress").data?.skills.find((s) => s.id === topic);
  const [sent, setSent] = useState<{ answer: Answer; model: string } | null>(null);

  const [grading, setGrading] = useState(false);
  const [error, setError] = useState("");

  /** Ответ уже сохранён, поэтому при сбое AI оценку можно попросить ещё раз. */
  async function grade(saved: { answer: Answer; model: string }) {
    setSent(saved);
    setError("");
    setGrading(true);
    try {
      setSent(await api<{ answer: Answer; model: string }>(`/api/answers/${saved.answer.id}/grade`, "POST"));
      void refresh("/api/progress");
    } catch (err) {
      setError(toApiError(err).message);
    }
    // Следующий вопрос зависит от балла, поэтому узнаём его только сейчас.
    await refresh(nextPath);
    setGrading(false);
  }

  return (
    <div className="max-w-3xl">
      <Link href="/knowledge" className="inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4 hover:text-ink">Все темы</Link>
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-[1.75rem] font-semibold tracking-tight">{skillName(topic)}</h1>
        {stat && <p className="text-sm text-muted">{stat.percent === null ? `Оценок: ${stat.scores.length}. Процент появится после ${MIN_SCORES}` : `Ваш уровень: ${stat.percent}%`}</p>}
      </div>
      {sent ? (
        <Result {...sent} busy={grading} error={error} onGrade={() => grade(sent)} onNext={() => setSent(null)} />
      ) : next.error?.status === 404 ? (
        <Panel><Empty title="Вопросов по этой теме пока нет" text="Выберите другую тему или спросите о ней помощника."><ButtonLink href="/knowledge">К темам</ButtonLink></Empty></Panel>
      ) : !next.data ? (
        <Wait of={next} />
      ) : (
        <AnswerForm key={next.data.id} question={next.data} onSaved={grade} />
      )}
    </div>
  );
}

function AnswerForm({ question, onSaved }: { question: Question; onSaved: (r: { answer: Answer; model: string }) => void }) {
  const [draft, saveDraft, clearDraft, appendDraft] = useDraft(`answer:${question.id}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const text = draft ?? "";
  useSetPageContext("questionId", question.id);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const saved = await api<{ answer: Answer; model: string }>("/api/answers", "POST", { questionId: question.id, text });
      clearDraft();
      onSaved(saved);
    } catch (err) {
      setError(toApiError(err).message);
      setBusy(false);
    }
  }

  return (
    <Panel>
      <h2 className="text-lg font-semibold leading-snug">{question.prompt}</h2>
      <form className="mt-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field label="Ваш ответ" htmlFor="answer" error={text.length > MAX ? `Ответ длиннее ${MAX} символов. Сократите его на ${text.length - MAX}.` : undefined}
          hint="Объясните, как это работает, и приведите пример. Ответ проверит Google Gemini, поэтому не пишите личные данные.">
          <textarea id="answer" rows={8} disabled={busy} value={text} onChange={(e) => saveDraft(e.target.value)} aria-invalid={text.length > MAX} className={inputClass} />
        </Field>
        <VoiceButton disabled={busy} onText={appendDraft} onBusy={setSpeaking} />
        <ErrorText className="mt-3">{error}</ErrorText>
        <Button type="submit" className="mt-4" disabled={busy || speaking || !text.trim() || text.length > MAX}>{busy ? "Сохраняем…" : "Проверить ответ"}</Button>
      </form>
    </Panel>
  );
}

type ResultProps = { answer: Answer; model: string; busy: boolean; error: string; onGrade: () => void; onNext: () => void };

function Result({ answer, model, busy, error, onGrade, onNext }: ResultProps) {
  useSetPageContext("questionId", answer.questionId);
  const { score, feedback } = answer;
  return (
    <>
      <Panel>
        <h2 className="text-lg font-semibold leading-snug">{answer.prompt}</h2>
        <p className="mt-4 whitespace-pre-wrap break-words rounded-md bg-sunken p-4">{answer.text}</p>
      </Panel>
      <div aria-live="polite">
        <Panel className="mt-6">
          {score === null || !feedback ? (
            <>
              <p className="font-medium">{busy ? "PrepAI проверяет ответ…" : "Ответ сохранён, но ещё не оценён"}</p>
              <ErrorText className="mt-2">{error}</ErrorText>
              {!busy && <Button className="mt-4" onClick={onGrade}>Проверить ещё раз</Button>}
            </>
          ) : (
            <>
              <p className="flex flex-wrap items-baseline gap-x-3"><span className={`text-4xl font-semibold tabular-nums ${score < 6 ? "text-warn" : "text-accent"}`}>{score}</span><span className="text-muted">из 10</span><span className="font-medium">{verdict(score)}</span></p>
              <p className="mt-3 max-w-[70ch]">{feedback.comment}</p>
              <div className="mt-5 grid gap-6 sm:grid-cols-2">
                <div><h3 className="mb-2 font-medium">Что верно</h3>{feedback.found.length ? <List items={feedback.found} /> : <p className="text-muted">Главных пунктов в ответе не нашлось.</p>}</div>
                <div><h3 className="mb-2 font-medium">Чего не хватило</h3>{feedback.missed.length ? <List items={feedback.missed} /> : <p className="text-muted">Все главные пункты названы.</p>}</div>
              </div>
              {feedback.errors.length > 0 && <div className="mt-6"><h3 className="mb-2 font-medium">Ошибки</h3><List items={feedback.errors} /></div>}
            </>
          )}
          <h3 className="mb-2 mt-6 font-medium">Пример сильного ответа</h3>
          <p className="max-w-[70ch]">{model}</p>
          <Button className="mt-6" variant={score === null ? "secondary" : "primary"} disabled={busy} onClick={onNext}>Следующий вопрос</Button>
          {score !== null && <p className="mt-5 border-t border-line pt-4 text-sm text-muted">Оценку поставил AI, он может ошибаться.</p>}
        </Panel>
      </div>
    </>
  );
}
