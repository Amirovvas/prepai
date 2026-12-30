"use client";

import Link from "next/link";
import { ActivityList } from "@/components/activity-list";
import { Scale } from "@/components/scale";
import { Bar, ButtonLink, PageHead, Panel, Wait } from "@/components/ui";
import { fromRow } from "@/lib/activity";
import { useApi } from "@/lib/api";
import { practiceHref, skillName } from "@/lib/skills";
import type { Part, Progress, Topic } from "@/lib/types";
import { useUser } from "@/lib/user";

const PARTS: Record<Part, string> = { knowledge: "Вопросы по стеку", algorithms: "Задачи", interview: "Последнее интервью" };

export function DashboardView() {
  const user = useUser();
  const progress = useApi<Progress>("/api/progress");
  const topics = useApi<{ items: Topic[] }>("/api/questions/topics").data?.items ?? [];
  const title = user.name ? `Здравствуйте, ${user.name}` : "Здравствуйте";

  if (!progress.data) return <><PageHead title={title} /><Wait of={progress} /></>;

  const { readiness: { score, parts, weights }, tasks, interviews, resume, skills, weakest: weak, activity } = progress.data;
  const known = skills.filter((s) => s.percent !== null).sort((a, b) => b.percent! - a.percent!);
  const next = weak[0];

  if (activity.length === 0) {
    return (
      <>
        <PageHead title={title} />
        <Panel>
          <h2 className="text-xl font-semibold">Пока нет данных</h2>
          <p className="mt-2 max-w-[60ch] text-muted">Ответьте на три вопроса по одной теме, и здесь появится первый навык. Готовность посчитаем, когда будут результаты хотя бы в двух разделах.</p>
          <ButtonLink href="/knowledge/javascript" className="mt-5">Ответить на первый вопрос</ButtonLink>
        </Panel>
      </>
    );
  }

  const facts = [
    ["Решено задач", `${tasks.solved} из ${tasks.total}`],
    ["Знания", parts.knowledge === null ? "Нет данных" : `${parts.knowledge}%`],
    ["Пройдено интервью", String(interviews)],
    ["Резюме", resume === null ? "Не загружено" : `${resume} из 100`],
  ];

  return (
    <>
      <PageHead title={title} text={user.role ?? undefined} />
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h2 className="text-base font-semibold">Готовность к собеседованию</h2>
          {next && <ButtonLink href={practiceHref(next.id, topics) ?? "/skills"}>Повторить: {skillName(next.id)}</ButtonLink>}
        </div>
        {score === null ? (
          <p className="mt-3 max-w-[60ch] text-muted">Пока мало данных. Нужны результаты хотя бы в двух разделах: вопросы, задачи или интервью.</p>
        ) : (
          <Scale value={score} label="Готовность к собеседованию" />
        )}
        <dl className="mt-6 grid gap-x-8 gap-y-3 border-t border-line pt-5 sm:grid-cols-3">
          {(Object.keys(PARTS) as Part[]).map((k) => (
            <div key={k} className="flex items-baseline justify-between gap-3 sm:block">
              <dt className="text-sm text-muted">{PARTS[k]}, вес {weights[k]}%</dt>
              <dd className="whitespace-nowrap font-semibold tabular-nums">{parts[k] === null ? "Нет данных" : `${parts[k]} из 100`}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <dl className="my-6 grid grid-cols-2 gap-x-8 gap-y-5 px-5 lg:grid-cols-4">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-muted">{k}</dt>
            <dd className="mt-0.5 text-xl font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title="Навыки" action={<Link href="/skills" className="-my-3 flex min-h-11 items-center text-sm font-medium text-accent underline underline-offset-4">Вся карта</Link>}>
          {known.length === 0 ? (
            <p className="text-muted">Процент появится после трёх ответов по одной теме.</p>
          ) : (
            <ul className="space-y-3.5">
              {known.map((s) => (
                <li key={s.id} className="grid grid-cols-[7rem_minmax(0,1fr)_3rem] items-center gap-3 text-sm">
                  <span>{skillName(s.id)}</span>
                  <Bar value={s.percent!} label={skillName(s.id)} />
                  <span className="text-right font-medium tabular-nums">{s.percent}%</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Слабые навыки">
          {weak.length === 0 ? (
            <p className="text-muted">Пока нет данных.</p>
          ) : (
            <ol className="divide-y divide-line">
              {weak.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <span><span className="font-medium">{skillName(s.id)}</span> <span className="ml-2 tabular-nums text-muted">{s.percent}%</span></span>
                  <ButtonLink variant="secondary" href={practiceHref(s.id, topics) ?? "/skills"} aria-label={`Тренировать ${skillName(s.id)}`}>Тренировать</ButtonLink>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
      <Panel title="Последние действия" className="mt-6"><ActivityList items={activity.map(fromRow)} /></Panel>
    </>
  );
}
