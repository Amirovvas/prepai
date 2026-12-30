"use client";

import { ChevronDown } from "lucide-react";
import { Bar, ButtonLink, PageHead, Panel, Tag, Wait } from "@/components/ui";
import { useApi } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { MIN_SCORES, practiceHref, SKILL_GROUPS, SKILLS, toNextLevel } from "@/lib/skills";
import type { Progress, Topic } from "@/lib/types";

export function SkillsView() {
  const topics = useApi<{ items: Topic[] }>("/api/questions/topics");
  const progress = useApi<Progress>("/api/progress");
  const head = <PageHead title="Skill Map" text="Процент по теме: среднее последних пяти оценок. Нажмите на навык, чтобы увидеть, из чего он сложился." />;
  if (!topics.data || !progress.data) return <>{head}<Wait of={topics.data ? progress : topics} /></>;

  const stats = progress.data.skills;
  const available = topics.data.items;
  return (
    <>
      {head}
      <div className="space-y-6">
        {SKILL_GROUPS.map((group) => (
          <Panel key={group} title={group}>
            <ul className="divide-y divide-line">
              {SKILLS.filter((s) => s.group === group).map((skill) => {
                const s = stats.find((x) => x.id === skill.id)!;
                const href = practiceHref(skill.id, available);
                const next = s.percent === null ? null : toNextLevel(s.percent);
                return (
                  <li key={skill.id}>
                    <details className="group">
                      <summary className="grid min-h-12 list-none grid-cols-[minmax(min-content,1fr)_auto_1.25rem] items-center gap-x-4 py-2 max-[22rem]:gap-x-2 sm:grid-cols-[11rem_minmax(0,1fr)_9.5rem_1.25rem]">
                        <span className={s.percent === null ? "text-muted" : "font-medium"}>{skill.name}</span>
                        <span className="max-sm:hidden">{s.percent !== null && <Bar value={s.percent} label={skill.name} />}</span>
                        <span className="text-right text-sm tabular-nums">
                          {s.percent === null ? <span className="text-muted">Нет данных</span> : <><b className="font-semibold">{s.percent}%</b> <span className="text-muted">{s.level}</span></>}
                          {next && <span className="block text-muted sm:whitespace-nowrap">до {next.level} {next.left}%</span>}
                        </span>
                        <ChevronDown size={18} className="text-muted transition-transform group-open:rotate-180" aria-hidden />
                      </summary>
                      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 text-sm">
                        <div className="space-y-1.5">
                          {skill.id === "algorithms" ? (
                            <p>Решено задач: {s.tasks}. Easy даёт 1 балл, Medium 2, Hard 3.</p>
                          ) : (
                            <p>Отвечено вопросов: {s.questions}{s.percent === null && href ? `. Для процента нужно хотя бы ${MIN_SCORES}` : ""}</p>
                          )}
                          {s.scores.length > 0 && <p className="flex flex-wrap items-center gap-1.5">Последние оценки: {s.scores.map((n, i) => <Tag key={i} tone={n < 6 ? "warn" : "good"}>{n}</Tag>)}</p>}
                          {s.lastAt && <p className="text-muted">Последняя активность: {shortDate(s.lastAt)}</p>}
                          {!href && <p className="text-muted">Вопросы по этой теме ещё не добавлены.</p>}
                        </div>
                        {href && <ButtonLink variant="secondary" href={href}>Тренировать</ButtonLink>}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          </Panel>
        ))}
      </div>
      <p className="mt-6 max-w-[70ch] text-sm text-muted">Это внутренняя оценка PrepAI, а не официальный уровень. Beginner до 20%, Basic до 40%, Intermediate до 60%, Good до 80%, Advanced выше.</p>
    </>
  );
}
