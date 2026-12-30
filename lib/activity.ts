import type { ActivityRow, Answer, Attempt, InterviewRow, ResumeRow } from "./types";

export type Activity = { id: string; title: string; result: string; at: string; href: string };

const HREF = {
  answer: (id: string) => `/knowledge/${id}`,
  attempt: (id: string) => `/challenges/${id}`,
  interview: (id: string) => `/interview/report?id=${id}`,
  resume: (id: string) => `/resume?id=${id}`,
};

export function fromRow({ type, id, target, title, result, of, at }: ActivityRow): Activity {
  const text = result === null ? "Без оценки"
    : type === "attempt" ? (result === of ? "Решена" : `${result} из ${of} тестов`)
    : `${result} из ${of}`;
  return { id, title, result: text, at, href: HREF[type](target) };
}

export const fromAnswer = (a: Answer) => fromRow({ type: "answer", id: a.id, target: a.topic, title: a.prompt, result: a.score, of: 10, at: a.at });
export const fromAttempt = (a: Attempt) => fromRow({ type: "attempt", id: a.id, target: a.taskId, title: a.title, result: a.passed, of: a.total, at: a.at });
export const fromInterview = (i: InterviewRow) => fromRow({ type: "interview", id: i.id, target: i.id, title: i.role, result: i.overall, of: 100, at: i.completedAt });
export const fromResume = (r: ResumeRow) => fromRow({ type: "resume", id: r.id, target: r.id, title: r.fileName, result: r.score, of: 100, at: r.at });
