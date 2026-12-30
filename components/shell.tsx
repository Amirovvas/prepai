"use client";

import clsx from "clsx";
import {
  BookOpenCheck, Code2, FileText, LayoutDashboard, ListChecks, LogOut, Map as MapIcon, Menu,
  MessageSquareText, MessagesSquare, Settings, UserRound, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { api, ME, signIn, toApiError, useApi } from "@/lib/api";
import { preloadPage } from "@/lib/preload";
import { usePageContext } from "@/lib/page-context";
import type { User } from "@/lib/types";
import { UserContext } from "@/lib/user";
import { AssistantChat } from "./assistant";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { ErrorText, Wait } from "./ui";

const NAV = [
  ["/dashboard", "Dashboard", LayoutDashboard],
  ["/challenges", "Coding Challenges", Code2],
  ["/knowledge", "Technical Knowledge", BookOpenCheck],
  ["/interview", "AI Interview", MessagesSquare],
  ["/resume", "Resume Analyzer", FileText],
  ["/skills", "Skill Map", MapIcon],
  ["/plan", "Learning Plan", ListChecks],
  ["/assistant", "PrepAI Assistant", MessageSquareText],
  ["/profile", "Profile", UserRound],
  ["/settings", "Settings", Settings],
] as const;

function Nav({ path, onGo }: { path: string; onGo?: () => void }) {
  const [error, setError] = useState("");

  async function logout() {
    setError("");
    try {
      await api("/api/auth/logout", "POST");
      signIn(null);
    } catch (err) {
      setError(`Выйти не получилось. ${toApiError(err).message}`);
    }
  }

  return (
    <nav aria-label="Разделы" className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3">
      {NAV.map(([href, label, Icon]) => {
        const on = path === href || path.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} onClick={onGo} onPointerEnter={() => preloadPage(href)} onFocus={() => preloadPage(href)} aria-current={on ? "page" : undefined}
            className={clsx("flex min-h-11 items-center gap-3 rounded-md px-3 text-sm", on ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:bg-sunken hover:text-ink")}>
            <Icon size={18} aria-hidden />
            {label}
          </Link>
        );
      })}
      <ErrorText className="mt-auto px-3">{error}</ErrorText>
      <button type="button" className="mt-auto flex min-h-11 items-center gap-3 rounded-md px-3 text-sm text-muted hover:bg-sunken hover:text-ink"
        onClick={logout}>
        <LogOut size={18} aria-hidden />
        Выйти
      </button>
    </nav>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const me = useApi<{ user: User | null }>(ME);
  const user = me.data?.user;
  const path = usePathname();
  const router = useRouter();
  const menu = useRef<HTMLDialogElement>(null);
  const helper = useRef<HTMLDialogElement>(null);
  // Пока панель закрыта, чат не загружается.
  const [helping, setHelping] = useState(false);
  const signedOut = user === null;

  // Данные страницы едут одновременно с проверкой входа, а не после неё.
  const waiting = user === undefined;
  useEffect(() => {
    if (waiting) preloadPage(path);
  }, [waiting, path]);

  useEffect(() => {
    if (signedOut) router.replace("/login");
  }, [signedOut, router]);

  const context = usePageContext();
  const prompts = context.taskId ? ["Дай подсказку", "Объясни условие проще", "Найди ошибку в моём коде"]
    : context.questionId ? ["Помоги начать ответ", "Разбери мой ответ"]
    : context.resumeId ? ["Что исправить в первую очередь?", "Почему такой балл?"]
    : ["Что такое замыкание?", "Зачем элементам списка нужен key?", "Чем PUT отличается от PATCH?"];
  const hideHelper = path === "/interview/session" || path === "/assistant";

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-surface focus:p-3">К содержимому</a>
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface lg:flex">
        <Link href="/dashboard" className="flex h-16 items-center px-6"><Logo /></Link>
        <Nav path={path} />
      </aside>

      <dialog ref={menu} aria-label="Меню" onClick={(e) => e.target === e.currentTarget && menu.current?.close()}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-surface text-ink backdrop:bg-black/40">
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between pl-6 pr-3">
            <Logo />
            <button type="button" aria-label="Закрыть меню" className="grid size-11 place-items-center" onClick={() => menu.current?.close()}><X size={20} aria-hidden /></button>
          </div>
          <Nav path={path} onGo={() => menu.current?.close()} />
        </div>
      </dialog>

      <div className="min-w-0">
        <header className="short:static sticky top-0 z-10 flex h-16 items-center gap-2 border-b border-line bg-canvas px-4 sm:px-8">
          <button type="button" aria-label="Открыть меню" className="-ml-2 grid size-11 place-items-center lg:hidden" onClick={() => menu.current?.showModal()}><Menu size={20} aria-hidden /></button>
          <span className="lg:hidden"><Logo /></span>
          <div className="ml-auto flex items-center gap-1">
            {!hideHelper && (
              <button type="button" onClick={() => { setHelping(true); helper.current?.showModal(); }} className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium hover:bg-sunken">
                <MessageSquareText size={18} aria-hidden />
                <span className="max-sm:sr-only">Спросить PrepAI</span>
              </button>
            )}
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
          {user ? <UserContext key={user.id} value={user}>{children}</UserContext> : <Wait of={me} />}
        </main>
      </div>

      <dialog ref={helper} aria-label="Помощник PrepAI" onClose={() => setHelping(false)} onClick={(e) => e.target === e.currentTarget && helper.current?.close()}
        className="m-0 ml-auto h-dvh max-h-none w-[26.25rem] max-w-full border-l border-line bg-canvas text-ink backdrop:bg-black/40">
        <div className="flex h-full flex-col">
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-line pl-4 pr-2">
            <h2 className="font-semibold">Помощник PrepAI</h2>
            <button type="button" aria-label="Закрыть помощника" className="grid size-11 place-items-center" onClick={() => helper.current?.close()}><X size={20} aria-hidden /></button>
          </div>
          <div className="min-h-0 flex-1">{helping && user && <AssistantChat key={JSON.stringify(context)} context={context} prompts={prompts} />}</div>
        </div>
      </dialog>
    </div>
  );
}
