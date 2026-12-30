"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { Button, difficultyTone, Empty, inputClass, PageHead, Pager, Panel, Tag, Wait } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { Page, Progress, TaskRow } from "@/lib/types";

const ALL = "Все";
const TOPICS = [
  "Arrays", "Strings", "Hash Tables", "Two Pointers", "Stack & Queue", "Sorting", "Searching",
  "Recursion", "Linked Lists", "Trees", "Basic Algorithms", "Time & Space Complexity",
];
const STATUS = { new: "Не начата", tried: "Есть попытки", solved: "Решена" };

export function ChallengesView() {
  const [topic, setTopic] = useState(ALL);
  const [difficulty, setDifficulty] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ page: String(page) });
  if (topic !== ALL) query.set("topic", topic);
  if (difficulty !== ALL) query.set("difficulty", difficulty);
  const statusId = Object.entries(STATUS).find(([, name]) => name === status)?.[0];
  if (statusId) query.set("status", statusId);
  const list = useApi<Page<TaskRow>>(`/api/tasks?${query}`);
  const tasks = useApi<Progress>("/api/progress").data?.tasks;
  const filters = [
    ["Тема", topic, setTopic, TOPICS],
    ["Сложность", difficulty, setDifficulty, ["Easy", "Medium", "Hard"]],
    ["Статус", status, setStatus, Object.values(STATUS)],
  ] as const;

  return (
    <>
      <PageHead title="Coding Challenges" text={`${tasks ? `Решено ${tasks.solved} из ${tasks.total}. ` : ""}Верность решения проверяют тесты.`} />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {filters.map(([label, value, set, options]) => (
          <label key={label} className="text-sm font-medium">{label}
            <select value={value} onChange={(e) => { set(e.target.value); setPage(1); }} className={clsx(inputClass, "mt-1.5 font-normal")}>
              {[ALL, ...options].map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        ))}
      </div>
      <Panel className="py-2">
        {!list.data ? <div className="py-3"><Wait of={list} /></div> : list.data.total === 0 ? (
          <Empty title="Таких задач пока нет" text="Попробуйте другую тему или сложность.">
            <Button variant="secondary" onClick={() => { setTopic(ALL); setDifficulty(ALL); setStatus(ALL); setPage(1); }}>Сбросить фильтры</Button>
          </Empty>
        ) : (
          <ul className="divide-y divide-line">
            {list.data.items.map((t) => (
              <li key={t.id}>
                <Link href={`/challenges/${t.id}`} className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3 hover:text-accent sm:grid-cols-[minmax(0,1fr)_9rem_5rem_7rem]">
                  <span className="font-medium">{t.title}</span>
                  <span className="text-sm text-muted max-sm:order-3">{t.topic}</span>
                  <span className="max-sm:text-right"><Tag tone={difficultyTone[t.difficulty]}>{t.difficulty}</Tag></span>
                  <span className={clsx("text-sm max-sm:order-4 max-sm:text-right", t.status === "solved" ? "font-medium text-accent" : "text-muted")}>{STATUS[t.status]}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {list.data && <Pager page={page - 1} total={list.data.total} onPage={(p) => setPage(p + 1)} />}
    </>
  );
}
