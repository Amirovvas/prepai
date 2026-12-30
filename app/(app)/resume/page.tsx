import type { Metadata } from "next";
import { ResumeView } from "./view";

export const metadata: Metadata = { title: "Resume Analyzer" };

export default function Page() {
  return <ResumeView />;
}
