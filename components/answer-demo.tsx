"use client";

import clsx from "clsx";
import { useState } from "react";

type Part = string | { good: string };
type Example = { name: string; answer: Part[]; score: number; title: string; note: string };

const EXAMPLES: Example[] = [
  {
    name: "Слабый",
    answer: ["Чтобы React не ругался в консоли. Обычно ставлю индекс, и предупреждение пропадает."],
    score: 2,
    title: "Чего не хватило",
    note: "Зачем key нужен на самом деле: по нему React узнаёт элемент между рендерами.",
  },
  {
    name: "Средний",
    answer: [{ good: "По key React узнаёт элемент между рендерами." }, " Обычно я беру ", { good: "id из данных" }, ", а индекс, если id нет."],
    score: 7,
    title: "Чего не хватило",
    note: "Что сломается с индексом: после вставки или сортировки состояние попадёт к чужому элементу.",
  },
  {
    name: "Сильный",
    answer: [
      { good: "По key React узнаёт элемент между рендерами." },
      " Если взять индекс, ",
      { good: "после сортировки состояние попадёт к чужому элементу" },
      ", поэтому беру ",
      { good: "id из данных" },
      ".",
    ],
    score: 10,
    title: "Всё раскрыто",
    note: "Есть причина, последствие и правильный выбор. На интервью такого ответа достаточно.",
  },
];

/** Один вопрос и три ответа на него: видно, за что ставится балл. */
export function AnswerDemo() {
  const [chosen, setChosen] = useState(1);
  return (
    <figure className="min-w-0 rounded-xl border border-line bg-surface p-5 sm:p-7">
      <figcaption className="text-sm text-muted">Пример разбора ответа, вопрос по React</figcaption>
      <p className="mt-3 text-lg font-semibold leading-snug">Зачем элементам списка нужен key и почему индекс не всегда подходит?</p>
      <div role="group" aria-label="Какой ответ разобрать" className="mt-5 grid grid-cols-3 gap-1 rounded-md bg-sunken p-1">
        {EXAMPLES.map((e, i) => (
          <button key={e.name} type="button" aria-pressed={i === chosen} onClick={() => setChosen(i)}
            className={clsx("min-h-11 rounded text-sm", i === chosen ? "bg-surface font-semibold text-ink" : "text-muted hover:text-ink")}>
            {e.name}
          </button>
        ))}
      </div>
      {/* Все три ответа лежат в одной ячейке, поэтому высота не прыгает. */}
      <div className="mt-4 grid" aria-live="polite">
        {EXAMPLES.map((e, i) => (
          <div key={e.name} className={clsx("col-start-1 row-start-1 flex flex-col", i !== chosen && "invisible")} aria-hidden={i !== chosen}>
            <blockquote className="flex-1 leading-relaxed">
              {e.answer.map((p, n) =>
                typeof p === "string" ? p : (
                  <mark key={n} className="bg-accent-soft px-0.5 text-ink underline decoration-accent decoration-2 underline-offset-4">{p.good}</mark>
                ),
              )}
            </blockquote>
            <div className="mt-5 grid gap-x-5 gap-y-3 border-t border-line pt-5 sm:grid-cols-[7.5rem_1fr]">
              <p className={clsx("whitespace-nowrap text-4xl font-semibold tabular-nums", e.score < 5 ? "text-warn" : "text-accent")}>
                {e.score}<span className="text-lg text-muted"> из 10</span>
              </p>
              <div>
                <p className="font-medium">{e.title}</p>
                <p className="text-muted">{e.note}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}
