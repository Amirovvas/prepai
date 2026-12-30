"use client";

import { AssistantChat } from "@/components/assistant";
import { PageHead } from "@/components/ui";

export function AssistantView() {
  return (
    <>
      <PageHead title="PrepAI Assistant" text="Объясняет темы для собеседования. Проверяйте важное по документации: помощник может ошибаться." />
      <div className="h-[calc(100dvh-16rem)] min-h-[min(24rem,calc(100dvh-2rem))] overflow-hidden rounded-lg border border-line bg-surface">
        <AssistantChat context={{}} prompts={["Что такое замыкание?", "Чем INNER JOIN отличается от LEFT JOIN?", "Что мне повторить в первую очередь?"]} />
      </div>
    </>
  );
}
