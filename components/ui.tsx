import clsx from "clsx";
import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";

const button = {
  base: "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
  primary: "bg-accent text-on-accent hover:opacity-90",
  secondary: "border border-line bg-surface text-ink hover:bg-sunken",
  quiet: "text-ink hover:bg-sunken",
  danger: "border border-bad text-bad hover:bg-bad-soft",
};
type Variant = "primary" | "secondary" | "quiet" | "danger";

export function Button({ variant = "primary", className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={clsx(button.base, button[variant], className)} {...rest} />;
}

export function ButtonLink({ variant = "primary", className, ...rest }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={clsx(button.base, button[variant], className as string)} {...rest} />;
}

export function PageHead({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight">{title}</h1>
        {text && <p className="mt-1.5 max-w-[65ch] text-muted">{text}</p>}
      </div>
      {children}
    </header>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={clsx("min-w-0 rounded-lg border border-line bg-surface p-5", className)}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Tag({ tone = "plain", children }: { tone?: "plain" | "good" | "warn" | "bad"; children: ReactNode }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium",
        { plain: "bg-sunken text-muted", good: "bg-accent-soft text-accent", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad" }[tone],
      )}
    >
      {children}
    </span>
  );
}

export const difficultyTone = { Easy: "good", Medium: "warn", Hard: "bad" } as const;

export function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-full overflow-hidden rounded-full bg-sunken">
      <div className={clsx("h-full rounded-full", value <= 40 ? "bg-warn" : "bg-accent")} style={{ width: `${value}%` }} />
    </div>
  );
}

export const inputClass =
  "w-full rounded-md border border-line bg-surface px-3 py-2.5 text-base placeholder:text-muted aria-invalid:border-bad";

export function Field({ label, error, hint, htmlFor, children }: { label: string; error?: string; hint?: ReactNode; htmlFor: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
      {error ? <p role="alert" className="mt-1.5 text-sm text-bad">{error}</p> : hint ? <p className="mt-1.5 text-sm text-muted">{hint}</p> : null}
    </div>
  );
}

export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="py-6">
      <p className="font-medium">{title}</p>
      <p className="mt-1 max-w-[60ch] text-muted">{text}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((x) => (
        <li key={x} className="relative pl-4 before:absolute before:left-0 before:top-[0.65em] before:h-1 before:w-1.5 before:rounded-sm before:bg-muted">{x}</li>
      ))}
    </ul>
  );
}

export function Pager({ page, total, size = 20, onPage }: { page: number; total: number; size?: number; onPage: (p: number) => void }) {
  const pages = Math.ceil(total / size);
  if (pages <= 1) return null;
  return (
    <nav aria-label="Страницы" className="mt-4 flex items-center gap-3 text-sm">
      <Button variant="secondary" disabled={page === 0} onClick={() => onPage(page - 1)}>Назад</Button>
      <span className="text-muted">{page + 1} из {pages}</span>
      <Button variant="secondary" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>Вперёд</Button>
    </nav>
  );
}

/** Пока данные едут с сервера или не приехали. */
export function Wait({ of: { error, retry } }: { of: { error?: { message: string }; retry: () => void } }) {
  if (!error) return <p className="text-muted" role="status">Загружаем…</p>;
  return (
    <div role="alert">
      <p>{error.message}</p>
      <Button variant="secondary" className="mt-3" onClick={retry}>Попробовать ещё раз</Button>
    </div>
  );
}

export function ErrorText({ children, className }: { children?: ReactNode; className?: string }) {
  return children ? <p role="alert" className={clsx("text-sm text-bad", className)}>{children}</p> : null;
}
