import { Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AnswerDemo } from "@/components/answer-demo";
import { Logo } from "@/components/logo";
import { Scale } from "@/components/scale";
import { ThemeToggle } from "@/components/theme-toggle";
import { Bar, ButtonLink } from "@/components/ui";

const NAV = [["#interview", "Интервью"], ["#tasks", "Задачи"], ["#resume", "Резюме"], ["#progress", "Прогресс"], ["#faq", "Вопросы"]];

const ASKED = [
  ["React", "Из-за чего компонент рендерится повторно?"],
  ["TypeScript", "Почему unknown безопаснее, чем any?"],
  ["REST API", "Когда вернуть 401, а когда 403?"],
];

const CODE = `function isBalanced(text) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const open = [];
  for (const c of text) {
    if ("([{".includes(c)) open.push(c);
    else if (c in pairs && open.pop() !== pairs[c]) return false;
  }
  return open.length === 0;
}`;

const WEAK: [string, number, string][] = [
  ["SQL", 35, "повторить тему и ответить на три вопроса"],
  ["TypeScript", 50, "разобрать дженерики и unknown"],
  ["Алгоритмы", 60, "решить две задачи Medium"],
];

const FAQ = [
  ["Это бесплатно?", "Да, оплаты на сайте нет."],
  ["Мне рано на собеседования. Есть смысл начинать?", "Да. Выберите тему, которую уже проходили, и ответьте на три вопроса. Станет видно, что вы можете объяснить, а что пока только узнаёте в лицо."],
  ["AI может ошибиться в оценке?", "Может. Поэтому рядом с баллом всегда написано, за что он поставлен, а в вопросах есть пример хорошего ответа. Верность кода проверяют тесты, а не AI."],
  ["Балл гарантирует, что меня возьмут?", "Нет. Это внутренняя оценка PrepAI: она показывает, что повторить, но не заменяет решение компании."],
  ["Что происходит с моими данными?", "Ответы, код и отчёты хранятся в вашем аккаунте, и его можно удалить вместе со всем содержимым. Проверяет их Google Gemini: на бесплатном тарифе Google может использовать тексты для улучшения своих сервисов, поэтому не пишите личные данные. Голосовые записи и файл резюме мы не сохраняем, а email, телефоны и ссылки скрываем до отправки."],
];

const wrap = "mx-auto max-w-6xl px-4 sm:px-8";
const h2 = "text-2xl font-semibold leading-tight tracking-tight sm:text-3xl";
const lead = "mt-4 max-w-[56ch] text-base text-muted sm:text-lg";

const Asked = ({ children }: { children: ReactNode }) => (
  <mark className="bg-accent-soft px-0.5 text-ink underline decoration-accent decoration-2 underline-offset-4">{children}</mark>
);

export default function Home() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-surface focus:p-3">К содержимому</a>
      <header className={`${wrap} flex h-16 items-center justify-between gap-4`}>
        <Logo />
        <nav aria-label="Разделы страницы" className="hidden gap-1 lg:flex">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} className="flex min-h-11 items-center rounded-md px-3 text-sm text-muted hover:text-ink">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <ButtonLink href="/login" variant="quiet">Войти</ButtonLink>
        </div>
      </header>

      <main id="main">
        <div className={`${wrap} grid grid-cols-[minmax(0,1fr)] items-center gap-12 pb-20 pt-10 lg:grid-cols-[1fr_1.05fr] lg:pb-28 lg:pt-16`}>
          <div>
            <h1 className="text-[clamp(1.75rem,9vw,2.25rem)] font-semibold leading-[1.1] tracking-tight sm:text-5xl">Узнайте, готовы ли вы к собеседованию</h1>
            <p className="mt-5 max-w-[52ch] text-lg text-muted">PrepAI задаёт те же вопросы, что и на техническом интервью, и показывает, где ответ слабый, пока это ещё можно исправить.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/register">Создать аккаунт</ButtonLink>
              <ButtonLink href="/login" variant="secondary">Войти</ButtonLink>
            </div>
          </div>
          <AnswerDemo />
        </div>

        <section id="interview" aria-labelledby="interview-title" className="border-y border-line bg-surface">
          <div className={`${wrap} py-16 lg:py-24`}>
            <h2 id="interview-title" className={`${h2} max-w-[24ch]`}>Пробное интервью по вакансии, на которую вы идёте</h2>
            <p className={lead}>Вставьте текст вакансии. Вопросы идут по одному: на слабый ответ будет уточнение, а в конце отчёт с правильными ответами.</p>
            <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
              <div>
                <h3 className="text-sm text-muted">Вы вставляете</h3>
                <p className="mt-3 text-lg leading-relaxed">
                  Ищем Junior Frontend. Нужны <Asked>React</Asked> и <Asked>TypeScript</Asked>, понимание <Asked>REST API</Asked>. Готовы учить, если вы умеете разбираться сами.
                </p>
              </div>
              <div>
                <h3 className="text-sm text-muted">PrepAI спрашивает</h3>
                <dl className="mt-3 divide-y divide-line border-y border-line">
                  {ASKED.map(([topic, question]) => (
                    <div key={topic} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[7rem_1fr]">
                      <dt className="font-semibold text-accent">{topic}</dt>
                      <dd className="text-lg leading-snug">{question}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
            <p className="mt-8 max-w-[65ch] text-muted">Короткое интервью: 5 вопросов, полное: 10. Можно прерваться и продолжить с того же места.</p>
          </div>
        </section>

        <section id="tasks" aria-labelledby="tasks-title" className={`${wrap} grid items-center gap-10 py-16 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:py-24`}>
          <div className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface max-lg:order-last">
            <p className="border-b border-line px-5 py-3 text-sm text-muted">Задача «Скобки», JavaScript</p>
            <pre tabIndex={0} aria-label="Пример решения" className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed"><code>{CODE}</code></pre>
            <dl className="grid grid-cols-[1.4fr_1fr_1fr] gap-4 border-t border-line px-5 py-4">
              <div><dt className="text-sm text-muted">Тесты</dt><dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-accent"><Check size={16} aria-hidden />6 из 6</dd></div>
              <div><dt className="text-sm text-muted">Время</dt><dd className="mt-0.5 font-mono font-semibold">O(n)</dd></div>
              <div><dt className="text-sm text-muted">Память</dt><dd className="mt-0.5 font-mono font-semibold">O(n)</dd></div>
            </dl>
          </div>
          <div>
            <h2 id="tasks-title" className={h2}>Задачи прямо в браузере</h2>
            <p className={lead}>Пишете код на сайте, тесты сразу говорят, верно ли решение. После этого разбор объясняет сложность и что улучшить.</p>
            <p className="mt-4 max-w-[56ch] text-muted">Застряли? Помощник даст подсказку, а не готовый ответ.</p>
          </div>
        </section>

        <section id="resume" aria-labelledby="resume-title" className="border-y border-line bg-surface">
          <div className={`${wrap} py-16 lg:py-24`}>
            <h2 id="resume-title" className={`${h2} max-w-[24ch]`}>Резюме, в котором видно, что вы сделали</h2>
            <p className={lead}>Загрузите PDF или DOCX. PrepAI оценит разделы, сравнит резюме с вакансией и предложит, как сказать точнее.</p>
            <dl className="mt-10 grid gap-x-16 gap-y-8 lg:grid-cols-2">
              <div>
                <dt className="text-sm text-muted">Было</dt>
                <dd className="mt-2 text-lg leading-relaxed text-muted sm:text-xl">Разработка интернет-магазина на React: корзина, фильтры, оплата.</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Стало</dt>
                <dd className="mt-2 text-lg font-medium leading-relaxed sm:text-xl">Интернет-магазин на React, где можно отфильтровать товары, собрать корзину и оплатить заказ. <span className="rounded bg-warn-soft px-1.5 text-warn">[укажите свой вклад и результат]</span></dd>
              </div>
            </dl>
            <p className="mt-8 max-w-[65ch] text-muted">Чего PrepAI не знает, он не придумывает, а просит дописать вас: за каждую строку спросят на интервью.</p>
          </div>
        </section>

        <section id="progress" aria-labelledby="progress-title" className={`${wrap} py-16 lg:py-24`}>
          <h2 id="progress-title" className={`${h2} max-w-[24ch]`}>Одна шкала вместо «вроде бы готовы»</h2>
          <p className={lead}>Ответы, задачи и интервью складываются в готовность от 0 до 100. Самые слабые темы становятся планом на три недели.</p>
          <figure className="mt-8">
            <Scale value={58} label="Пример готовности к собеседованию" />
            <ul className="mt-10 divide-y divide-line border-y border-line">
              {WEAK.map(([name, percent, todo]) => (
                <li key={name} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 py-4 sm:grid-cols-[8rem_12rem_3rem_1fr]">
                  <span className="font-semibold">{name}</span>
                  <span className="max-sm:order-last max-sm:col-span-2"><Bar value={percent} label={name} /></span>
                  <span className="text-right font-medium tabular-nums">{percent}%</span>
                  <span className="text-muted max-sm:order-last max-sm:col-span-2">В плане: {todo}</span>
                </li>
              ))}
            </ul>
            <figcaption className="mt-3 text-sm text-muted">Пример. Ваши цифры появятся после первых ответов.</figcaption>
          </figure>
        </section>

        <section id="faq" aria-labelledby="faq-title" className="border-t border-line">
          <div className={`${wrap} grid gap-8 py-16 lg:grid-cols-[1fr_1.8fr] lg:gap-16 lg:py-24`}>
            <h2 id="faq-title" className={h2}>Что обычно спрашивают</h2>
            <div className="divide-y divide-line border-y border-line">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group">
                  <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 text-base font-medium hover:text-accent">
                    {q}
                    <span aria-hidden className="relative size-3.5 shrink-0 before:absolute before:inset-x-0 before:top-1.5 before:h-0.5 before:bg-current after:absolute after:inset-y-0 after:left-1.5 after:w-0.5 after:bg-current group-open:after:hidden" />
                  </summary>
                  <p className="max-w-[62ch] pb-5 text-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="start-title" className="bg-accent text-on-accent">
          <div className={`${wrap} flex flex-wrap items-center justify-between gap-x-12 gap-y-6 py-14 lg:py-20`}>
            <div>
              <h2 id="start-title" className={h2}>Начните с одного вопроса</h2>
              <p className="mt-3 max-w-[48ch] text-base sm:text-lg">Ответьте своими словами, как на интервью, и посмотрите, чего не хватило.</p>
            </div>
            <Link href="/register" className="inline-flex min-h-12 items-center rounded-md bg-on-accent px-6 font-medium text-accent hover:opacity-90 focus-visible:outline-on-accent">Создать аккаунт</Link>
          </div>
        </section>
      </main>

      <footer className={`${wrap} flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-8 text-sm text-muted`}>
        <p>PrepAI, учебный проект</p>
        <p className="flex gap-6">
          <Link href="/login" className="flex min-h-11 items-center underline underline-offset-4 hover:text-ink">Войти</Link>
          <Link href="/register" className="flex min-h-11 items-center underline underline-offset-4 hover:text-ink">Создать аккаунт</Link>
        </p>
      </footer>
    </>
  );
}
