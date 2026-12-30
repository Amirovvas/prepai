import type { Metadata } from "next";
import { ChallengesView } from "./view";

export const metadata: Metadata = { title: "Coding Challenges" };

export default function Page() {
  return <ChallengesView />;
}
