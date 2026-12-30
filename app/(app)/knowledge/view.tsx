"use client";

import Link from "next/link";
import { Bar, PageHead, Panel, Wait } from "@/components/ui";
import { useApi } from "@/lib/api";
import { plural } from "@/lib/format";
import { SKILL_GROUPS, SKILLS } from "@/lib/skills";
import type { Progress, Topic } from "@/lib/types";

export function KnowledgeView() {
  const topics = useApi<{ items: Topic[] }>("/api/questions/topics");
  const progress = useApi<Progress>("/api/progress");
  const head = <PageHead title="Technical Knowledge" text="Выберите тему и отвечайте своими словами, как на собеседовании." />;
  if (!topics.data || !progress.data) return <>{head}<Wait of={topics.data ? progress : topics} /></>;

  const total = new Map(topics.data.items.map((t) => [t.topic, t.total]));
  const percent = new Map(progress.data.skills.map((s) => [s.id, s.percent]));
  const ready = SKILLS.filter((s) => total.has(s.id));
  const later = SKILLS.filter((s) => !total.has(s.id) && s.id !== "algorithms");
  return (
    <>
      {head}
      <div className="space-y-6">
        {SKILL_GROUPS.filter((g) => ready.some((s) => s.group === g)).map((g) => (
          <Panel key={g} title={g}>
            <ul className="divide-y divide-line">
              {ready.filter((s) => s.group === g).map((s) => {
                const p = percent.get(s.id) ?? null;
                return (
                  <li key={s.id}>
                    <Link href={`/knowledge/${s.id}`} className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 py-2 hover:text-accent sm:grid-cols-[10rem_6rem_minmax(0,1fr)_6rem]">
                      <span className="font-medium">{s.name}</span>
                      <span className="text-sm text-muted max-sm:order-3">{plural(total.get(s.id)!, "вопрос", "вопроса", "вопросов")}</span>
                      <span className="max-sm:hidden">{p !== null && <Bar value={p} label={s.name} />}</span>
                      <span className="text-right text-sm tabular-nums">{p === null ? <span className="text-muted">Нет данных</span> : <b className="font-semibold">{p}%</b>}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>
        ))}
      </div>
      <p className="mt-6 max-w-[80ch] text-sm text-muted">Скоро: {later.map((s) => s.name).join(", ")}.</p>
    </>
  );
}
