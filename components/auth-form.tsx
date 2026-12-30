"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { api, ME, signIn, toApiError, useApi } from "@/lib/api";
import type { User } from "@/lib/types";
import { useOnLeave } from "@/lib/use-on-leave";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { Button, ErrorText, Field, inputClass } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const user = useApi<{ user: User | null }>(ME).data?.user;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const register = mode === "register";

  // Сработает и после отправки формы, и если вход уже был раньше.
  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  useOnLeave(() => { setBusy(false); setErrors({}); });

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { name, email, password } = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const next: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Введите email в виде name@example.com";
    if (register && password.length < 8) next.password = "Пароль должен быть не короче 8 символов";
    if (!password) next.password = "Введите пароль";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const result = await api<{ user: User }>(`/api/auth/${mode}`, "POST", register ? { name, email, password } : { email, password });
      // Страница останется в памяти, а пароль в ней нет.
      form.reset();
      signIn(result.user);
    } catch (err) {
      const { message, fields } = toApiError(err);
      setErrors(Object.keys(fields).length ? fields : { form: message });
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8">
        <Link href="/" className="flex min-h-11 items-center"><Logo /></Link>
        <ThemeToggle />
      </header>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 pb-24 pt-8">
        <h1 className="text-[1.75rem] font-semibold tracking-tight">{register ? "Создать аккаунт" : "Войти"}</h1>
        <p className="mt-2 text-muted">{register ? "Ответы, решения и отчёты сохранятся в аккаунте. Запомните пароль: восстановить его пока нельзя." : "Продолжите с того места, где остановились."}</p>
        {/* method="post": если скрипты ещё не загрузились, пароль не попадёт в адрес страницы. */}
        <form method="post" onSubmit={submit} noValidate className="mt-6 space-y-4">
          {register && (
            <Field label="Имя, если хотите" htmlFor="name" error={errors.name}>
              <input id="name" name="name" autoComplete="name" maxLength={80} aria-invalid={!!errors.name} className={inputClass} />
            </Field>
          )}
          <Field label="Email" htmlFor="email" error={errors.email}>
            <input id="email" name="email" type="email" autoComplete="email" aria-invalid={!!errors.email} className={inputClass} />
          </Field>
          <Field label="Пароль" htmlFor="password" error={errors.password} hint={register ? "Не короче 8 символов" : undefined}>
            <input id="password" name="password" type="password" autoComplete={register ? "new-password" : "current-password"} aria-invalid={!!errors.password} className={inputClass} />
          </Field>
          <ErrorText>{errors.form}</ErrorText>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? (register ? "Создаём…" : "Входим…") : register ? "Создать аккаунт" : "Войти"}</Button>
        </form>
        <p className="mt-6 text-sm text-muted">
          {register ? "Уже есть аккаунт? " : "Нет аккаунта? "}
          <Link href={register ? "/login" : "/register"} className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4">{register ? "Войти" : "Создать аккаунт"}</Link>
        </p>
      </main>
    </div>
  );
}
