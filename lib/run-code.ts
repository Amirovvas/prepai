import type { TestCase } from "./types";

export type TestResult = { ok: boolean; actual?: string; error?: string };
export type RunOutput = {
  results: TestResult[];
  logs: string[];
  /** Ошибка всего запуска: код не разобрался, нет функции или вышло время. */
  error?: string;
};

export const TIME_LIMIT_MS = 3000;

const WORKER = `
const show = (v) => { try { return v === undefined ? "undefined" : JSON.stringify(v); } catch { return String(v); } };
onmessage = (e) => {
  const { code, fn, tests } = e.data;
  const logs = [];
  const log = (...a) => { if (logs.length < 50) logs.push(a.map((x) => typeof x === "string" ? x : show(x)).join(" ").slice(0, 500)); };
  console.log = console.info = console.warn = console.error = log;
  let f;
  try {
    f = new Function(code + "\\n;return typeof " + fn + " === 'function' ? " + fn + " : undefined;")();
  } catch (err) {
    postMessage({ results: [], logs, error: String(err) });
    return;
  }
  if (!f) { postMessage({ results: [], logs, error: "Не найдена функция " + fn }); return; }
  const results = tests.map((t) => {
    try {
      const actual = f(...structuredClone(t.args));
      return { ok: show(actual) === show(t.expected), actual: show(actual) };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  });
  postMessage({ results, logs });
};`;

// Сеть внутри запрещена политикой CSP, доступа к странице и её данным нет: у iframe другой источник.
const FRAME = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:"><script>
const w = new Worker(URL.createObjectURL(new Blob([${JSON.stringify(WORKER)}], { type: "text/javascript" })));
w.onmessage = (e) => parent.postMessage({ kind: "done", out: e.data }, "*");
w.onerror = (e) => parent.postMessage({ kind: "done", out: { results: [], logs: [], error: e.message || "Ошибка запуска" } }, "*");
onmessage = (e) => w.postMessage(e.data);
parent.postMessage({ kind: "ready" }, "*");
<\/script>`;

export function runCode(code: string, fn: string, tests: TestCase[]): Promise<RunOutput> {
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.style.display = "none";
    frame.srcdoc = FRAME;

    const finish = (out: RunOutput) => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      frame.remove(); // вместе с iframe останавливается и Worker
      resolve(out);
    };
    const timedOut = () =>
      finish({ results: [], logs: [], error: "Превышено время: код работал дольше 3 секунд" });
    const failedToStart = () =>
      finish({ results: [], logs: [], error: "Не удалось запустить код. Попробуйте ещё раз" });

    let timer = setTimeout(failedToStart, 10000);
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.contentWindow) return;
      if (e.data?.kind === "ready") {
        clearTimeout(timer);
        timer = setTimeout(timedOut, TIME_LIMIT_MS);
        frame.contentWindow?.postMessage({ code, fn, tests }, "*");
      } else if (e.data?.kind === "done") {
        finish(e.data.out);
      }
    };
    window.addEventListener("message", onMessage);
    document.body.appendChild(frame);
  });
}
