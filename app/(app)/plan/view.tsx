"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { Bar, Button, ButtonLink, ErrorText, PageHead, Panel, Wait } from "@/components/ui";
import { api, peek, setData, toApiError, useApi } from "@/lib/api";
import { plural } from "@/lib/format";
import { skillName } from "@/lib/skills";
import type { Plan, PlanStep } from "@/lib/types";

const PATH = "/api/plan";

/** Текст пункта и куда он ведёт. href = null: заданий на сайте пока нет. */
function stepView(s: PlanStep): { text: string; href: string | null } {
  if (s.type === "task") return { text: `Решить задачу «${s.title}», ${s.difficulty}`, href: `/challenges/${s.target}` };
  if (s.type === "resume") return { text: "Проверить резюме и исправить слабые места", href: "/resume" };
  if (s.type === "interview") return { text: "Пройти Full Interview и сравнить балл с прошлым", href: "/interview" };
  const name = skillName(s.target);
  if (s.questions === 0) return { text: `${name}: повторить тему самостоятельно`, href: null };
  return { text: `${name}: повторить тему и ответить на ${plural(s.questions, "вопрос", "вопроса", "вопросов")}`, href: `/knowledge/${s.target}` };
}

export function PlanView() {
  const query = useApi<{ plan: Plan | null }>(PATH);
  const [error, setError] = useState("");
  const [noRole, setNoRole] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function build() {
    setBusy(true);
    setError("");
    setNoRole(false);
    try {
      setData(PATH, await api(PATH, "POST"));
    } catch (err) {
      const problem = toApiError(err);
      setError(problem.message);
      setNoRole(problem.status === 409);
    }
    setConfirming(false);
    setBusy(false);
  }

  async function toggle({ id, done }: PlanStep) {
    setError("");
    const mark = (value: boolean) => {
      const plan = peek<{ plan: Plan | null }>(PATH)?.plan;
      if (!plan) return;
      const steps = plan.steps.map((s) => (s.id === id ? { ...s, done: value } : s));
      setData(PATH, { plan: { ...plan, steps, done: steps.filter((s) => s.done).length } });
    };
    // Отметка видна сразу, а если сервер её не принял, возвращается обратно.
    mark(!done);
    try {
      await api(`${PATH}/steps/${encodeURIComponent(id)}`, "PATCH", { done: !done });
    } catch (err) {
      mark(done);
      setError(toApiError(err).message);
    }
  }

  if (!query.data) return <><PageHead title="Learning Plan" /><Wait of={query} /></>;
  const { plan } = query.data;
  const problem = <ErrorText className="mb-4">{error}</ErrorText>;

  if (!plan) {
    return (
      <>
        <PageHead title="Learning Plan" />
        <Panel>
          <h2 className="font-medium">Плана пока нет</h2>
          <p className="mb-4 mt-1 max-w-[60ch] text-muted">Составим его на три недели: темы под ваше направление, начиная со слабых, и задачи от простых к сложным.</p>
          {problem}
          <div className="flex flex-wrap gap-3">
            <Button onClick={build} disabled={busy}>{busy ? "Составляем…" : "Составить план"}</Button>
            {noRole && <ButtonLink variant="secondary" href="/profile">Выбрать направление</ButtonLink>}
          </div>
        </Panel>
      </>
    );
  }

  const weeks = [...new Set(plan.steps.map((s) => s.week))];
  return (
    <>
      <PageHead title="Learning Plan" text={`${plan.role ? `Цель: собеседование на ${plan.role}. ` : ""}План начинается с самых слабых тем.`}>
        {!confirming && <Button variant="secondary" onClick={() => setConfirming(true)}>Обновить план</Button>}
      </PageHead>
      {confirming && (
        <Panel className="mb-6">
          <p className="mb-4 max-w-[60ch]">Новый план учтёт ваши последние результаты. Отметки о выполнении в старом плане сбросятся.</p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={build} disabled={busy}>{busy ? "Составляем…" : "Составить заново"}</Button>
            <Button variant="secondary" disabled={busy} onClick={() => setConfirming(false)}>Оставить этот</Button>
          </div>
        </Panel>
      )}
      {problem}
      <div className="mb-6 max-w-md">
        <p className="mb-2 text-sm"><b className="font-semibold tabular-nums">{plan.done} из {plan.total}</b> <span className="text-muted">выполнено</span></p>
        <Bar value={Math.round((plan.done / plan.total) * 100)} label="Выполнено пунктов плана" />
      </div>
      <div className="space-y-6">
        {weeks.map((week) => (
          <Panel key={week} title={`Неделя ${week}`}>
            <ul className="divide-y divide-line">
              {plan.steps.filter((s) => s.week === week).map((s) => {
                const { text, href } = stepView(s);
                return (
                  <li key={s.id} className="flex items-center gap-x-3 max-[22rem]:flex-col max-[22rem]:items-stretch max-[22rem]:pb-2">
                    <label className="flex min-h-12 min-w-0 flex-1 items-center gap-3 py-2">
                      <input type="checkbox" checked={s.done} onChange={() => toggle(s)} className="size-5 shrink-0 accent-[var(--accent)]" />
                      <span className={clsx("min-w-0 break-words", s.done && "text-muted line-through")}>{text}</span>
                    </label>
                    {href && <Link href={href} aria-label={`Открыть: ${text}`} className="grid min-h-11 place-items-center px-2 max-[22rem]:ml-6 max-[22rem]:self-start text-sm font-medium text-accent underline underline-offset-4">Открыть</Link>}
                  </li>
                );
              })}
            </ul>
          </Panel>
        ))}
      </div>
    </>
  );
}
