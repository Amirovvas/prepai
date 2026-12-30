import type { Metadata } from "next";
import { PlanView } from "./view";

export const metadata: Metadata = { title: "Learning Plan" };

export default function Page() {
  return <PlanView />;
}
