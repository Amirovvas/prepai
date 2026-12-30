"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api, toApiError } from "@/lib/api";
import { useOnLeave } from "@/lib/use-on-leave";
import { Button, ErrorText } from "./ui";

const LIMIT = 180;
/** Chrome, Edge и Firefox пишут WebM или OGG, Safari пишет MP4. */
const TYPES = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"];
const recordType = () => (typeof MediaRecorder === "undefined" || !navigator.mediaDevices ? undefined : TYPES.find((t) => MediaRecorder.isTypeSupported(t)));
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function micError(err: unknown) {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError") return "Нет доступа к микрофону. Разрешите его в настройках сайта рядом с адресом страницы.";
  if (name === "NotFoundError") return "Микрофон не найден. Подключите его или напишите ответ текстом.";
  return "Не удалось включить микрофон. Возможно, его занимает другая программа.";
}

type Props = {
  disabled?: boolean;
  /** Расшифровка готова: её нужно добавить к тексту ответа. */
  onText: (text: string) => void;
  /** Пока идёт запись или расшифровка, отправлять ответ рано. */
  onBusy: (busy: boolean) => void;
};

/** Запись ответа голосом. Текст попадает в поле ответа, где его можно исправить. */
export function VoiceButton({ disabled, onText, onBusy }: Props) {
  const type = useSyncExternalStore(() => () => {}, recordType, () => undefined);
  const [phase, setPhase] = useState<"idle" | "starting" | "recording" | "sending">("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  /** Запись, которую не удалось расшифровать: её можно отправить ещё раз, не наговаривая заново. */
  const [failed, setFailed] = useState<Blob | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  // Номер записи. Если он сменился, прошлая запись отменена и её результат не нужен.
  const session = useRef(0);

  function go(next: typeof phase) {
    setPhase(next);
    onBusy(next !== "idle");
  }

  function cancel() {
    session.current++;
    recorder.current?.stream.getTracks().forEach((t) => t.stop());
    recorder.current = null;
    go("idle");
  }
  useOnLeave(() => { cancel(); setFailed(null); setError(""); });

  useEffect(() => {
    if (phase !== "recording") return;
    const started = Date.now();
    const timer = setInterval(() => {
      const now = Math.floor((Date.now() - started) / 1000);
      setSeconds(now);
      if (now >= LIMIT && recorder.current?.state === "recording") recorder.current.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [phase]);

  async function start() {
    const id = ++session.current;
    setError("");
    setFailed(null);
    setSeconds(0);
    go("starting");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Пока человек разрешал микрофон, он мог уйти со страницы.
      if (session.current !== id) return stream.getTracks().forEach((t) => t.stop());
      const rec = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 32_000 });
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => { parts.push(e.data); };
      rec.onstop = () => {
        rec.stream.getTracks().forEach((t) => t.stop());
        if (session.current === id) void transcribe(new Blob(parts, { type }));
      };
      recorder.current = rec;
      rec.start();
      go("recording");
    } catch (err) {
      stream?.getTracks().forEach((t) => t.stop());
      if (session.current !== id) return;
      setError(micError(err));
      go("idle");
    }
  }

  async function transcribe(audio: Blob) {
    const id = ++session.current;
    setError("");
    setFailed(null);
    go("sending");
    try {
      const { text } = await api<{ text: string }>("/api/transcribe", "POST", audio);
      if (session.current !== id) return;
      onText(text);
    } catch (err) {
      if (session.current !== id) return;
      const problem = toApiError(err);
      setError(problem.message);
      // 4xx значит, что с самой записью что-то не так. Повтор поможет только при сбое или лимите.
      if (problem.status === 0 || problem.status === 429 || problem.status >= 500) setFailed(audio);
    }
    go("idle");
  }

  if (!type) return null;
  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-3">
        {phase === "recording" ? (
          <>
            <Button variant="danger" onClick={() => recorder.current?.stop()}><Square size={16} aria-hidden />Закончить запись</Button>
            <Button variant="quiet" onClick={cancel}>Отменить</Button>
            <span className="text-sm tabular-nums text-muted" role="timer">{clock(seconds)} из {clock(LIMIT)}</span>
          </>
        ) : (
          <Button variant="secondary" disabled={disabled || phase !== "idle"} onClick={start}>
            <Mic size={18} aria-hidden />{phase === "sending" ? "Расшифровываем…" : phase === "starting" ? "Включаем микрофон…" : "Ответить голосом"}
          </Button>
        )}
        {failed && phase === "idle" && <Button variant="secondary" onClick={() => transcribe(failed)}>Расшифровать ещё раз</Button>}
      </div>
      <p className="sr-only" role="status">{phase === "recording" ? "Идёт запись" : phase === "sending" ? "Расшифровываем запись" : ""}</p>
      <ErrorText className="mt-2">{error}</ErrorText>
      <p className="mt-2 text-sm text-muted">До трёх минут. Запись расшифрует Google Gemini, мы её не храним. Текст можно исправить перед отправкой.</p>
    </div>
  );
}
