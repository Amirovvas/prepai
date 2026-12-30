"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { History } from "@/components/activity-list";
import { Button, ButtonLink, ErrorText, Field, inputClass, PageHead, Panel, Wait } from "@/components/ui";
import { fromInterview } from "@/lib/activity";
import { api, setData, toApiError, useApi } from "@/lib/api";
import { useDraft } from "@/lib/drafts";
import { ROLES, SKILLS } from "@/lib/skills";
import type { Interview } from "@/lib/types";
import { useOnLeave } from "@/lib/use-on-leave";
import { useUser } from "@/lib/user";

const MAX = 10000;
const FORMATS = [["quick", "Quick Interview", "5 вопросов, 10–15 минут"], ["full", "Full Interview", "10 вопросов, 20–30 минут"]] as const;
// Алгоритмическая задача есть в каждом интервью, отдельно её выбирать не нужно.
const TECH = SKILLS.filter((s) => s.id !== "algorithms");
const LEVELS = ["Лёгкая", "Обычная", "Сложная"];

export function InterviewView() {
  const router = useRouter();
  const user = useUser();
  const current = useApi<{ interview: Interview | null }>("/api/interviews/current");
  const startRole = ROLES.find((r) => r.name === user.role) ?? ROLES[0];
  const [role, setRole] = useState(startRole.name);
  const [tech, setTech] = useState(startRole.skills);
  const [format, setFormat] = useState<"quick" | "full">("quick");
  const [level, setLevel] = useState("Обычная");
  const [draft, saveDraft, clearDraft] = useDraft("vacancy");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const vacancy = draft ?? "";
  const open = current.data?.interview;

  useOnLeave(() => setBusy(false));

  async function start() {
    setBusy(true);
    setError("");
    try {
      // Незаконченное интервью всегда одно: новое его заменяет.
      setData("/api/interviews/current", await api("/api/interviews", "POST", { role, format, level, tech, vacancy }));
      clearDraft();
      router.push("/interview/session");
    } catch (err) {
      const { message, fields } = toApiError(err);
      setError(Object.values(fields)[0] ?? message);
      setBusy(false);
    }
  }

  const head = <PageHead title="AI Interview" text="Вопросы идут по одному. Баллы и правильные ответы вы увидите в отчёте." />;
  // Ждём, есть ли начатое интервью: иначе форма прыгнула бы вниз, когда оно появится.
  if (!current.data) return <>{head}<Wait of={current} /></>;

  return (
    <>
      {head}
      {open && (
        <Panel className="mb-6 border-accent">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div><h2 className="font-semibold">Интервью не закончено</h2><p className="text-muted">{open.role}, вопрос {open.question} из {open.questions}</p></div>
            <ButtonLink href="/interview/session">Продолжить</ButtonLink>
          </div>
        </Panel>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Новое интервью">
          <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); start(); }}>
            <Field label="Роль" htmlFor="role">
              <select id="role" value={role} className={inputClass} onChange={(e) => { setRole(e.target.value); setTech(ROLES.find((r) => r.name === e.target.value)!.skills); }}>
                {ROLES.map((r) => <option key={r.name}>{r.name}</option>)}
              </select>
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">Формат</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {FORMATS.map(([id, name, text]) => (
                  <label key={id} className={clsx("rounded-md border p-3.5", format === id ? "border-accent bg-accent-soft" : "border-line hover:bg-sunken")}>
                    <span className="flex items-center gap-2.5 font-medium"><input type="radio" name="format" checked={format === id} onChange={() => setFormat(id)} className="size-4 accent-[var(--accent)]" />{name}</span>
                    <span className="ml-[1.625rem] block text-sm text-muted">{text}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">Технологии</legend>
              <div className="flex flex-wrap gap-2">
                {TECH.map(({ id: t, name }) => {
                  const on = tech.includes(t);
                  return (
                    <label key={t} className={clsx("flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm", on ? "border-accent bg-accent-soft" : "border-line hover:bg-sunken")}>
                      <input type="checkbox" checked={on} className="size-4 accent-[var(--accent)]" onChange={() => setTech(on ? tech.filter((x) => x !== t) : [...tech, t])} />{name}
                    </label>
                  );
                })}
              </div>
              {tech.length === 0 && <p role="alert" className="mt-1.5 text-sm text-bad">Выберите хотя бы одну технологию</p>}
            </fieldset>
            <Field label="Сложность" htmlFor="level">
              <select id="level" value={level} onChange={(e) => setLevel(e.target.value)} className={inputClass}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
            </Field>
            <Field label="Текст вакансии, если есть" htmlFor="vacancy" error={vacancy.length > MAX ? `Текст длиннее ${MAX} символов. Сократите его на ${vacancy.length - MAX}.` : undefined} hint="Технологии из вакансии спросим в первую очередь">
              <textarea id="vacancy" rows={5} value={vacancy} onChange={(e) => saveDraft(e.target.value)} aria-invalid={vacancy.length > MAX} className={inputClass} />
            </Field>
            <div>
              <p className="mb-4 text-sm text-muted">Вопросы задаёт и ответы читает Google Gemini, поэтому не пишите личные данные.</p>
              <ErrorText className="mb-3">{error}</ErrorText>
              <Button type="submit" disabled={busy || tech.length === 0 || vacancy.length > MAX}>{busy ? "Начинаем…" : "Начать интервью"}</Button>
              {open && <p className="mt-2 text-sm text-warn">Незаконченное интервью будет заменено новым.</p>}
            </div>
          </form>
        </Panel>
        <Panel title="Прошлые интервью"><History path="/api/interviews" row={fromInterview} empty="Здесь появятся отчёты." /></Panel>
      </div>
    </>
  );
}
