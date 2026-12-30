import type { Metadata } from "next";
import { KnowledgeView } from "./view";

export const metadata: Metadata = { title: "Technical Knowledge" };

export default function Page() {
  return <KnowledgeView />;
}
