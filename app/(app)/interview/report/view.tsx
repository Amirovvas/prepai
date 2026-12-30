"use client";

import { useSearchParams } from "next/navigation";
import { Scale } from "@/components/scale";
import { Bar, ButtonLink, Empty, List, PageHead, Panel, Tag, Wait } from "@/components/ui";
import { useApi } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Interview } from "@/lib/types";

export function ReportView() {
  const id = useSearchParams().get("id");
  const query = useApi<{ interview: Interview }>(id && `/api/interviews/${encodeURIComponent(id)}`);
  const iv = query.data?.interview;
  const r = iv?.report;
  if (id && !iv && query.error?.status !== 404) return <Wait of={query} />;
  if (!iv || !r) {
    return <Panel><Empty title="Отчёт не найден" text="Возможно, интервью ещё не закончено или в адресе ошибка."><ButtonLink href="/interview">К интервью</ButtonLink></Empty></Panel>;
  }
  const parts = [["Technical Knowledge", r.technical], ["Problem Solving", r.problemSolving], ["Communication", r.communication]] as const;
  return (
    <>
      <PageHead title="Interview Report" text={`${iv.role}, ${formatDate(iv.completedAt!)}`}><ButtonLink href="/interview" variant="secondary">Новое интервью</ButtonLink></PageHead>
      <Panel title="Общий балл">
        <Scale value={r.overall} label="Общий балл интервью" />
        <div className="mt-6 grid gap-6 border-t border-line pt-5 sm:grid-cols-3">
          {parts.map(([k, v]) => <div key={k}><p className="mb-2 flex justify-between text-sm"><span>{k}</span><b className="font-semibold tabular-nums">{v}</b></p><Bar value={v} label={k} /></div>)}
        </div>
      </Panel>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Сильные стороны">{r.strengths.length ? <List items={r.strengths} /> : <p className="text-muted">Пока выделить нечего.</p>}</Panel>
        <Panel title="Слабые стороны">{r.weaknesses.length ? <List items={r.weaknesses} /> : <p className="text-muted">Явных пробелов нет.</p>}</Panel>
        <Panel title="Что сделать дальше"><List items={r.tips} /></Panel>
      </div>
      <Panel title="Разбор вопросов" className="mt-6">
        <ul className="divide-y divide-line">
          {iv.items.map((x, i) => (
            <li key={i}>
              <details>
                <summary className="flex min-h-12 list-none items-center justify-between gap-4 py-3"><span className="font-medium">{x.prompt}</span><Tag tone={(x.score ?? 0) < 6 ? "warn" : "good"}>{x.score} из 10</Tag></summary>
                <div className="space-y-4 pb-5">
                  <div><p className="text-sm text-muted">Ваш ответ</p><p className="whitespace-pre-wrap break-words">{x.answer}</p></div>
                  {x.followUp && <div><p className="text-sm text-muted">Уточнение: {x.followUp}</p><p className="whitespace-pre-wrap break-words">{x.followAnswer}</p></div>}
                  {x.comment && <div><p className="text-sm text-muted">Комментарий</p><p className="max-w-[75ch]">{x.comment}</p></div>}
                  {!!x.missed?.length && <div><p className="mb-1 text-sm text-muted">Чего не хватило</p><List items={x.missed} /></div>}
                  <div><p className="text-sm text-muted">Пример сильного ответа</p><p className="max-w-[75ch]">{x.model}</p></div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </Panel>
      <p className="mt-6 text-sm text-muted">Баллы и комментарии поставил AI, он может ошибаться. Это не прогноз, возьмут ли вас на работу.</p>
    </>
  );
}
