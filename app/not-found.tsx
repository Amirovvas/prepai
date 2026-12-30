import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24">
      <h1 className="text-2xl font-semibold">Такой страницы нет</h1>
      <p className="mt-2 text-muted">Возможно, ссылка устарела или в адресе опечатка.</p>
      <ButtonLink href="/dashboard" className="mt-6">Открыть Dashboard</ButtonLink>
    </main>
  );
}
