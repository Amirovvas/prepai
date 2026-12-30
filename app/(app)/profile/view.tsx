"use client";

import { useState } from "react";
import { History } from "@/components/activity-list";
import { Button, ErrorText, Field, inputClass, PageHead, Panel } from "@/components/ui";
import { fromAnswer, fromAttempt, fromInterview, fromResume } from "@/lib/activity";
import { api, ME, setData, signIn, toApiError, useApi } from "@/lib/api";
import { dropDrafts } from "@/lib/drafts";
import { formatDate } from "@/lib/format";
import { ROLES } from "@/lib/skills";
import type { Progress, User } from "@/lib/types";
import { useUser } from "@/lib/user";

const EMPTY = "В этом разделе пока пусто.";
const TABS = [
  ["Вопросы", <History key="answers" path="/api/answers" row={fromAnswer} empty={EMPTY} />],
  ["Задачи", <History key="attempts" path="/api/attempts" row={fromAttempt} empty={EMPTY} />],
  ["Интервью", <History key="interviews" path="/api/interviews" row={fromInterview} empty={EMPTY} />],
  ["Резюме", <History key="resumes" path="/api/resumes" row={fromResume} empty={EMPTY} />],
] as const;

export function ProfileView() {
  const user = useUser();
  const progress = useApi<Progress>("/api/progress").data;
  const [name, setName] = useState(user.name ?? "");
  const [role, setRole] = useState(user.role ?? "");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState(0);

  async function save() {
    setNote("Сохраняем…");
    setError("");
    try {
      setData(ME, await api<{ user: User }>("/api/profile", "PATCH", { name, role: role || null }));
      setNote("Сохранено");
    } catch (err) {
      setNote("");
      setError(toApiError(err).message);
    }
  }

  const score = progress?.readiness.score;
  const facts = [
    ["Email", user.email],
    ["Дата регистрации", formatDate(user.createdAt)],
    ["Готовность", !progress ? "…" : score === null ? "Пока мало данных" : `${score} из 100`],
    ["Решено задач", progress ? `${progress.tasks.solved} из ${progress.tasks.total}` : "…"],
  ];

  return (
    <>
      <PageHead title="Profile" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Данные">
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <Field label="Имя" htmlFor="p-name"><input id="p-name" maxLength={80} value={name} onChange={(e) => { setName(e.target.value); setNote(""); }} className={inputClass} /></Field>
            <Field label="Направление" htmlFor="p-role" hint="По нему составляется план подготовки">
              <select id="p-role" value={role} onChange={(e) => { setRole(e.target.value); setNote(""); }} className={inputClass}><option value="">Не выбрано</option>{ROLES.map((r) => <option key={r.name}>{r.name}</option>)}</select>
            </Field>
            <ErrorText>{error}</ErrorText>
            <div className="flex items-center gap-3">
              <Button type="submit">Сохранить</Button>
              <span role="status" className="text-sm text-muted">{note}</span>
            </div>
          </form>
        </Panel>
        <Panel title="Аккаунт">
          <dl className="space-y-3">
            {facts.map(([k, v]) => (
              <div key={k} className="flex flex-wrap justify-between gap-x-4"><dt className="text-muted">{k}</dt><dd className="break-all font-medium">{v}</dd></div>
            ))}
          </dl>
        </Panel>
      </div>
      <Panel title="История" className="mt-6">
        <div className="mb-4 flex flex-wrap gap-1" role="group" aria-label="Раздел истории">
          {TABS.map(([label], i) => <Button key={label} variant="quiet" aria-pressed={tab === i} className={tab === i ? "bg-accent-soft text-accent" : "text-muted"} onClick={() => setTab(i)}>{label}</Button>)}
        </div>
        {TABS[tab][1]}
      </Panel>
      <DeleteAccount userId={user.id} />
    </>
  );
}

function DeleteAccount({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await api("/api/profile", "DELETE", { password });
      dropDrafts(userId);
      signIn(null);
    } catch (err) {
      setError(toApiError(err).message);
      setBusy(false);
    }
  }

  return (
    <Panel title="Удалить аккаунт" className="mt-6">
      <p className="max-w-[60ch] text-muted">Удалятся ответы, решения, интервью, разборы резюме, план и переписка с помощником. Вернуть их будет нельзя.</p>
      {!open ? <Button variant="danger" className="mt-4" onClick={() => setOpen(true)}>Удалить аккаунт</Button> : (
        <form method="post" className="mt-4 max-w-sm space-y-4" onSubmit={(e) => { e.preventDefault(); remove(); }}>
          <Field label="Пароль для подтверждения" htmlFor="p-password" error={error}>
            <input id="p-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} className={inputClass} />
          </Field>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="danger" disabled={!password || busy}>{busy ? "Удаляем…" : "Удалить навсегда"}</Button>
            <Button variant="secondary" onClick={() => { setOpen(false); setPassword(""); setError(""); }}>Оставить аккаунт</Button>
          </div>
        </form>
      )}
    </Panel>
  );
}
