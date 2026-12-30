import { preload } from "./api";

const PAGES: Record<string, string[]> = {
  "/dashboard": ["/api/progress", "/api/questions/topics"],
  "/challenges": ["/api/tasks?page=1", "/api/progress"],
  "/knowledge": ["/api/questions/topics", "/api/progress"],
  "/interview": ["/api/interviews/current", "/api/interviews?page=1"],
  "/interview/session": ["/api/interviews/current"],
  "/resume": ["/api/resumes?page=1"],
  "/skills": ["/api/questions/topics", "/api/progress"],
  "/plan": ["/api/plan"],
  "/assistant": ["/api/assistant/messages"],
  "/profile": ["/api/progress", "/api/answers?page=1"],
};

/** Что понадобится странице. Адреса должны совпадать с теми, что она запрашивает сама. */
export function pageData(path: string): string[] {
  const [, section, id] = path.split("/");
  if (section === "challenges" && id) return [`/api/tasks/${id}`, `/api/attempts?taskId=${id}`];
  if (section === "knowledge" && id) return [`/api/questions/next?topic=${id}`, "/api/progress"];
  return PAGES[path] ?? [];
}

/** Начинает загрузку заранее: при наведении на ссылку или пока проверяется вход. */
export const preloadPage = (path: string) => pageData(path).forEach(preload);
