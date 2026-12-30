"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { Button, ButtonLink, difficultyTone, Empty, ErrorText, List, Panel, Tag, Wait } from "@/components/ui";
import { api, refresh, toApiError, useApi } from "@/lib/api";
import { useDraft } from "@/lib/drafts";
import { shortDate } from "@/lib/format";
import { useSetPageCode, useSetPageContext } from "@/lib/page-context";
import { runCode, type RunOutput } from "@/lib/run-code";
import type { Attempt, Page, Solution, Task } from "@/lib/types";

const CodeEditor = dynamic(() => import("@/components/code-editor"), {
  ssr: false,
  loading: () => <div className="grid h-80 place-items-center rounded-md border border-line text-muted">Открываем редактор…</div>,
});

const MAX = 10000;
const call = (task: Task, args: unknown[]) => `${task.fn}(${args.map((a) => JSON.stringify(a)).join(", ")})`;

export function ChallengeView({ id }: { id: string }) {
  const task = useApi<Task>(`/api/tasks/${encodeURIComponent(id)}`);
  if (task.data) return <Challenge task={task.data} />;
  if (task.error?.status !== 404) return <Wait of={task} />;
  return <Panel><Empty title="Такой задачи нет" text="Возможно, в адресе ошибка."><ButtonLink href="/challenges">Все задачи</ButtonLink></Empty></Panel>;
}

function Challenge({ task }: { task: Task }) {
  const [draft, saveDraft, clearDraft] = useDraft(`code:${task.id}`);
  const code = draft ?? task.starter;
  const [busy, setBusy] = useState<"run" | "submit" | "review" | null>(null);
  const [run, setRun] = useState<{ out: RunOutput; submit: boolean } | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [error, setError] = useState("");
  const [showSolution, setShowSolution] = useState(false);
  const attemptsPath = `/api/attempts?taskId=${task.id}`;
  const attempts = useApi<Page<Attempt>>(attemptsPath);
  const review = attempt?.review;
  // Решение загружается, только когда его попросили или нужно сравнить сложность.
  const solution = useApi<Solution>(showSolution || review ? `/api/tasks/${task.id}/solution` : null);
  const examples = task.tests.slice(0, 2);
  const tooLong = code.length > MAX;
  const blocked = busy !== null || !code.trim() || tooLong;

  const firstError = run?.out.error ?? run?.out.results.find((r) => r.error)?.error;
  useSetPageContext("taskId", task.id);
  useSetPageCode(draft ?? "", firstError);

  async function onRun() {
    setBusy("run");
    setError("");
    setAttempt(null);
    setRun({ out: await runCode(code, task.fn, examples), submit: false });
    setBusy(null);
  }

  async function onSubmit() {
    setBusy("submit");
    setError("");
    setAttempt(null);
    const out = await runCode(code, task.fn, task.tests);
    const passed = out.results.filter((r) => r.ok).length;
    setRun({ out, submit: true });
    try {
      // Результат тестов сохраняется сразу, разбор приходит отдельно.
      const saved = await api<{ attempt: Attempt }>("/api/attempts", "POST", { taskId: task.id, code, passed });
      setAttempt(saved.attempt);
      void refresh(attemptsPath);
      await getReview(saved.attempt);
    } catch (err) {
      setError(`Решение не сохранено. ${toApiError(err).message}`);
      setBusy(null);
    }
  }

  async function getReview(saved: Attempt) {
    setBusy("review");
    setError("");
    try {
      setAttempt((await api<{ attempt: Attempt }>(`/api/attempts/${saved.id}/review`, "POST")).attempt);
    } catch (err) {
      setError(toApiError(err).message);
    }
    setBusy(null);
  }

  const passed = run?.out.results.filter((r) => r.ok).length ?? 0;
  const total = run?.submit ? task.tests.length : examples.length;
  const firstBad = run?.out.results.findIndex((r) => !r.ok) ?? -1;

  return (
    <>
      <Link href="/challenges" className="inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4 hover:text-ink">Все задачи</Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight">{task.title}</h1>
        <Tag tone={difficultyTone[task.difficulty]}>{task.difficulty}</Tag>
        <Tag>{task.topic}</Tag>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="min-w-0 space-y-6">
          <Panel title="Условие">
            <p>{task.description}</p>
            <h3 className="mb-2 mt-5 font-medium">Примеры</h3>
            <div className="space-y-2">
              {examples.map((t, i) => (
                <pre key={i} className="whitespace-pre-wrap break-words rounded-md bg-sunken p-3 font-mono text-[13px]">{call(task, t.args)}{"\n"}вернёт {JSON.stringify(t.expected)}</pre>
              ))}
            </div>
          </Panel>
          <Panel title="Попытки">
            {!attempts.data ? <Wait of={attempts} /> : attempts.data.total === 0 ? <p className="text-muted">Вы ещё не отправляли решение.</p> : (
              <ul className="divide-y divide-line">
                {attempts.data.items.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-muted">{shortDate(a.at)}</span>
                    <span className={a.passed === a.total ? "font-medium text-accent" : ""}>{a.passed} из {a.total} тестов</span>
                    <button type="button" className="min-h-11 text-accent underline underline-offset-4" onClick={() => saveDraft(a.code)}>Вернуть код</button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="min-w-0 space-y-6">
          <div>
            <CodeEditor value={code} onChange={saveDraft} />
            {tooLong && <p role="alert" className="mt-2 text-sm text-bad">Код длиннее {MAX} символов. Сократите его, чтобы отправить.</p>}
            <div className="mt-3 flex flex-wrap gap-3">
              <Button onClick={onSubmit} disabled={blocked}>{busy === "submit" ? "Проверяем…" : "Submit Solution"}</Button>
              <Button variant="secondary" onClick={onRun} disabled={blocked}>{busy === "run" ? "Запускаем…" : "Run Code"}</Button>
              <Button variant="quiet" className="sm:ml-auto" disabled={code === task.starter || busy !== null} onClick={clearDraft}>Начать заново</Button>
            </div>
            <p className="mt-3 text-sm text-muted">Тесты идут в вашем браузере. После Submit код разбирает Google Gemini.</p>
          </div>

          <div aria-live="polite" className="space-y-6">
            {run && (
              <Panel title={run.submit ? "Проверка решения" : "Запуск на примерах"} action={<Tag tone={passed === total ? "good" : "bad"}>{passed} из {total} тестов</Tag>}>
                {run.out.error && <pre className="whitespace-pre-wrap break-words rounded-md bg-bad-soft p-3 font-mono text-[13px] text-bad">{run.out.error}</pre>}
                {!run.out.error && passed === total && <p>{run.submit ? "Все тесты пройдены, задача решена." : "Примеры проходят. Отправьте решение, чтобы проверить его на всех тестах."}</p>}
                {!run.out.error && firstBad >= 0 && (
                  <div>
                    <p className="mb-2">Не прошёл тест {firstBad + 1}:</p>
                    <pre className="whitespace-pre-wrap break-words rounded-md bg-sunken p-3 font-mono text-[13px]">
                      {call(task, task.tests[firstBad].args)}{"\n"}ожидалось: {JSON.stringify(task.tests[firstBad].expected)}{"\n"}
                      {run.out.results[firstBad].error ? `ошибка: ${run.out.results[firstBad].error}` : `получено: ${run.out.results[firstBad].actual}`}
                    </pre>
                  </div>
                )}
                {run.out.logs.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-2 text-sm text-muted">Вывод console.log</p>
                    <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-md bg-sunken p-3 font-mono text-[13px]">{run.out.logs.join("\n")}</pre>
                  </div>
                )}
              </Panel>
            )}
            {busy === "review" && <p className="text-muted">PrepAI разбирает код…</p>}
            {error && (
              <div>
                <ErrorText>{error}</ErrorText>
                {attempt && !review && <Button variant="secondary" className="mt-3" disabled={busy !== null} onClick={() => getReview(attempt)}>Разобрать ещё раз</Button>}
              </div>
            )}
            {run?.submit && review && (
              <Panel title="AI Code Review">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted"><tr><th className="pb-2 font-normal">Сложность</th><th className="pb-2 font-normal">Ваш код</th><th className="pb-2 font-normal">Эталон</th></tr></thead>
                  <tbody className="divide-y divide-line border-y border-line">
                    {[["По времени", review.time, solution.data?.time], ["По памяти", review.space, solution.data?.space]].map(([k, a, b]) => (
                      <tr key={k}><th className="py-2.5 pr-3 font-normal">{k}</th><td className="py-2.5 pr-3 font-semibold">{a}</td><td className="py-2.5">{b ?? "…"}</td></tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-4">{review.explanation}{!review.sure && " Оценка приблизительная, проверьте её сами."}</p>
                <h3 className="mb-2 mt-5 font-medium">Что улучшить</h3>
                <List items={review.improvements} />
                <p className="mt-5 border-t border-line pt-4 text-sm text-muted">Разбор написал AI, он может ошибаться. Верность решения определили тесты.</p>
              </Panel>
            )}
          </div>

          <div>
            <Button variant="secondary" aria-expanded={showSolution} onClick={() => setShowSolution(!showSolution)}>{showSolution ? "Hide Solution" : "Show Solution"}</Button>
            {showSolution && <div className="mt-3">{solution.data ? <CodeEditor value={solution.data.solution} readOnly /> : <Wait of={solution} />}</div>}
          </div>
        </div>
      </div>
    </>
  );
}
