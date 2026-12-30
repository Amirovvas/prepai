import type { Metadata } from "next";
import { SessionView } from "./view";

export const metadata: Metadata = { title: "Интервью" };

export default function Page() {
  return <SessionView />;
}
