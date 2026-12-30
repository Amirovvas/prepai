import type { Metadata } from "next";
import { SkillsView } from "./view";

export const metadata: Metadata = { title: "Skill Map" };

export default function Page() {
  return <SkillsView />;
}
