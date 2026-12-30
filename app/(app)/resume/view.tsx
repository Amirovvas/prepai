"use client";

import { FileText, Upload } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Bar, Button, ErrorText, Field, inputClass, List, PageHead, Pager, Panel, Tag, Wait } from "@/components/ui";
import { api, refresh, setData, toApiError, useApi } from "@/lib/api";
import { useDraft } from "@/lib/drafts";
import { shortDate } from "@/lib/format";
import { useSetPageContext } from "@/lib/page-context";
import { ROLES } from "@/lib/skills";
import type { Page, Resume, ResumeRow } from "@/lib/types";
import { useUser } from "@/lib/user";

const MAX_FILE = 5 * 1024 * 1024;
const MAX = 10000;
const SECTIONS = { structure: "Структура", skills: "Навыки", projects: "Проекты", experience: "Опыт", ats: "Читаемость для программ отбора" };

/** Проверяем не только расширение, но и первые байты: PDF начинается с %PDF, DOCX это zip. */
async function checkFile(f: File): Promise<string | null> {
  const ext = f.name.toLowerCase().split(".").pop();
  if (ext !== "pdf" && ext !== "docx") return "Подходят только PDF и DOCX";
  if (f.size === 0) return "Файл пустой";
  if (f.size > MAX_FILE) return "Файл больше 5 МБ. Сожмите его или уберите картинки";
  const head = new TextDecoder("latin1").decode(await f.slice(0, 4).arrayBuffer());
  if (ext === "pdf" ? head !== "%PDF" : !head.startsWith("PK")) return `Содержимое не похоже на ${ext.toUpperCase()}. Сохраните файл заново`;
  return null;
}

export function ResumeView() {
  const user = useUser();
  const [page, setPage] = useState(1);
  const listPath = `/api/resumes?page=${page}`;
  const history = useApi<Page<ResumeRow>>(listPath);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(user.role ?? ROLES[0].name);
  // Открытый разбор хранится в адресе: ссылка из истории ведёт прямо на него.
  const openId = useSearchParams().get("id");
  const setOpenId = (id: string | null) => window.history.replaceState(null, "", id ? `/resume?id=${id}` : "/resume");
  const [removing, setRemoving] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState("");
  const [draft, saveDraft] = useDraft("resume-vacancy");
  const vacancy = draft ?? "";
  const list = history.data?.items ?? [];
  const reportId = openId ?? list[0]?.id;
  const query = useApi<{ resume: Resume }>(reportId ? `/api/resumes/${encodeURIComponent(reportId)}` : null);
  const report = query.data?.resume;
  const at = list.findIndex((r) => r.id === reportId);
  const before = at >= 0 ? list[at + 1] : undefined;
  useSetPageContext("resumeId", report?.id);

  async function pick(f: File | undefined) {
    setFile(null);
    setError("");
    if (!f) return;
    const problem = await checkFile(f);
    if (problem) setError(problem);
    else setFile(f);
  }

  async function analyze() {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("role", target);
      form.set("vacancy", vacancy);
      const { resume } = await api<{ resume: Resume }>("/api/resumes", "POST", form);
      setData(`/api/resumes/${resume.id}`, { resume });
      setOpenId(resume.id);
      setFile(null);
      setPage(1);
      void refresh("/api/resumes?page=1");
    } catch (err) {
      const { message, fields } = toApiError(err);
      setError(Object.values(fields)[0] ?? message);
    }
    setBusy(false);
  }

  async function remove(id: string) {
    setRemoving(null);
    setRemoveError("");
    try {
      await api(`/api/resumes/${id}`, "DELETE");
      if (id === reportId) setOpenId(null);
      if (list.length === 1 && page > 1) setPage(page - 1);
      await refresh(listPath);
    } catch (err) {
      setRemoveError(toApiError(err).message);
    }
  }

  return (
    <>
      <PageHead title="Resume Analyzer" text="Загрузите резюме и вставьте вакансию: увидите, что совпадает и что стоит описать лучше." />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <div className="min-w-0 space-y-6">
          <Panel title="Новый анализ">
            <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); analyze(); }}>
              <div>
                <label htmlFor="file" className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-muted p-4 text-center hover:bg-sunken has-focus-visible:outline-2 has-focus-visible:outline-accent"
                  onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
                  {file ? <FileText size={22} aria-hidden /> : <Upload size={22} aria-hidden />}
                  <span className="max-w-full break-all font-medium">{file ? file.name : "Выберите файл или перетащите сюда"}</span>
                  <span className="text-sm text-muted">PDF или DOCX, до 5 МБ</span>
                  <input id="file" type="file" accept=".pdf,.docx" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                {error && <p role="alert" className="mt-1.5 text-sm text-bad">{error}</p>}
              </div>
              <Field label="Желаемая позиция" htmlFor="target"><select id="target" value={target} onChange={(e) => setTarget(e.target.value)} className={inputClass}>{ROLES.map((r) => <option key={r.name}>{r.name}</option>)}</select></Field>
              <Field label="Текст вакансии, если есть" htmlFor="job" error={vacancy.length > MAX ? `Текст длиннее ${MAX} символов. Сократите его на ${vacancy.length - MAX}.` : undefined}>
                <textarea id="job" rows={5} value={vacancy} onChange={(e) => saveDraft(e.target.value)} aria-invalid={vacancy.length > MAX} className={inputClass} />
              </Field>
              <Button type="submit" disabled={!file || busy || vacancy.length > MAX}>{busy ? "Анализируем…" : "Проанализировать"}</Button>
              <p className="text-sm text-muted">Текст резюме разбирает Google Gemini. Email, телефоны и ссылки перед отправкой скрываем, имя остаётся. Сам файл не сохраняем, только отчёт.</p>
            </form>
          </Panel>
          {list.length > 0 && (
            <Panel title="История">
              <ul className="divide-y divide-line">
                {list.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
                    <button type="button" aria-pressed={r.id === reportId} onClick={() => setOpenId(r.id)} className="min-h-11 min-w-0 flex-1 truncate text-left hover:text-accent"><b className="font-medium">{r.fileName}</b> <span className="text-muted">{shortDate(r.at)}, {r.score}</span></button>
                    <button type="button" className="min-h-11 px-1 text-bad underline underline-offset-4" onBlur={() => setRemoving(null)}
                      onClick={() => (removing === r.id ? remove(r.id) : setRemoving(r.id))}>
                      {removing === r.id ? "Точно удалить?" : "Удалить"}
                    </button>
                  </li>
                ))}
              </ul>
              <ErrorText className="mt-2">{removeError}</ErrorText>
              <Pager page={page - 1} total={history.data!.total} onPage={(p) => setPage(p + 1)} />
            </Panel>
          )}
        </div>
        <div className="min-w-0 space-y-6" aria-live="polite">
          {!history.data ? <Wait of={history} /> : reportId && !report ? (
            query.error?.status === 404 ? <Panel><p>Такого разбора нет. Возможно, он удалён.</p></Panel> : <Wait of={query} />
          ) : !report ? <Panel><p className="font-medium">Здесь появится отчёт</p><p className="mt-1 text-muted">Общий балл, оценка разделов, сильные и слабые места, советы.</p></Panel> : (
            <>
              <Panel title="Отчёт" action={<Tag>{report.role}</Tag>}>
                <p className="text-4xl font-semibold tabular-nums text-accent">{report.score}<span className="text-lg text-muted"> из 100</span></p>
                {before && <p className="mt-1 text-sm text-muted">Прошлая версия, {before.fileName}: {before.score}</p>}
                <ul className="mt-6 space-y-4">
                  {report.sections.map((s) => <li key={s.id}><p className="mb-1.5 flex justify-between gap-3"><span className="font-medium">{SECTIONS[s.id]}</span><span className={s.score === null ? "text-muted" : "tabular-nums"}>{s.score ?? "Без балла"}</span></p>{s.score !== null && <Bar value={s.score} label={SECTIONS[s.id]} />}<p className="mt-1.5 text-sm text-muted">{s.note}</p></li>)}
                </ul>
              </Panel>
              {report.match && (
                <Panel title="Совпадение с вакансией" action={<b className="font-semibold tabular-nums">{report.match.percent}%</b>}>
                  <dl className="space-y-3">
                    <div><dt className="mb-1.5 text-sm text-muted">Есть в резюме</dt><dd>{report.match.have.length ? <ul className="space-y-2">{report.match.have.map((x) => <li key={x.name}><Need tone="good">{x.name}</Need>{x.quote !== x.name && <span className="ml-2 text-sm text-muted">«{x.quote}»</span>}</li>)}</ul> : "Совпадений нет"}</dd></div>
                    <div><dt className="mb-1.5 text-sm text-muted">Не указано</dt><dd className="flex flex-wrap gap-1.5">{report.match.lack.length ? report.match.lack.map((x) => <Need key={x} tone="warn">{x}</Need>) : "Все требования подтверждены"}</dd></div>
                    {report.match.study.length > 0 && <div><dt className="mb-1.5 text-sm text-muted">Повторить перед собеседованием</dt><dd><List items={report.match.study} /></dd></div>}
                  </dl>
                </Panel>
              )}
              <div className="grid gap-6 sm:grid-cols-2">
                <Panel title="Сильные стороны">{report.strengths.length ? <List items={report.strengths} /> : <p className="text-muted">Пока выделить нечего.</p>}</Panel>
                <Panel title="Слабые стороны">{report.weaknesses.length ? <List items={report.weaknesses} /> : <p className="text-muted">Явных пробелов нет.</p>}</Panel>
              </div>
              <Panel title="Что улучшить"><List items={report.suggestions} />
                {report.missing.length > 0 && <p className="mt-5 text-sm text-muted">Для этой позиции часто просят: {report.missing.join(", ")}. Если вы это знаете, укажите в резюме.</p>}
              </Panel>
              {report.examples.length > 0 && (
                <Panel title="Как переписать">
                  <ul className="divide-y divide-line">
                    {report.examples.map((x) => (
                      <li key={x.before} className="space-y-3 py-4 first:pt-0 last:pb-0">
                        <div><p className="text-sm text-muted">Было</p><p className="break-words">{x.before}</p></div>
                        <div><p className="text-sm text-muted">Стало</p><p className="break-words font-medium">{x.after}</p></div>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
              <p className="text-sm text-muted">Разбор написал AI, он может ошибаться. Добавляйте в резюме только то, что было на самом деле.</p>
            </>
          )}
        </div>
      </div>
    </>
  );
}

/** Требование вакансии бывает длинным, поэтому в отличие от Tag переносится по строкам. */
const Need = ({ tone, children }: { tone: "good" | "warn"; children: string }) => (
  <span className={`rounded px-2 py-0.5 text-sm font-medium ${tone === "good" ? "bg-accent-soft text-accent" : "bg-warn-soft text-warn"}`}>{children}</span>
);
