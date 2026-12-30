import type { Metadata } from "next";
import { ChallengeView } from "./view";

export const metadata: Metadata = { title: "Задача" };

export default async function Page({ params }: PageProps<"/challenges/[id]">) {
  return <ChallengeView id={(await params).id} />;
}
