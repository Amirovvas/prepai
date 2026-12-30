import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportView } from "./view";

export const metadata: Metadata = { title: "Отчёт об интервью" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ReportView />
    </Suspense>
  );
}
