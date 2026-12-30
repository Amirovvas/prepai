import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SKILLS, skillName } from "@/lib/skills";
import { TopicView } from "./view";

export const generateStaticParams = () => SKILLS.map((s) => ({ topic: s.id }));

export async function generateMetadata({ params }: PageProps<"/knowledge/[topic]">): Promise<Metadata> {
  return { title: `Вопросы: ${skillName((await params).topic)}` };
}

export default async function Page({ params }: PageProps<"/knowledge/[topic]">) {
  const { topic } = await params;
  if (!SKILLS.some((s) => s.id === topic)) notFound();
  return <TopicView topic={topic} />;
}
