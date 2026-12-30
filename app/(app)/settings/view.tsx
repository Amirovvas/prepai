"use client";

import { setTheme } from "@/components/theme-toggle";
import { Button, PageHead, Panel } from "@/components/ui";

export function SettingsView() {
  return (
    <>
      <PageHead title="Settings" />
      <div className="space-y-6">
        <Panel title="Тема">
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setTheme("light")}>Светлая</Button>
            <Button variant="secondary" onClick={() => setTheme("dark")}>Тёмная</Button>
          </div>
        </Panel>
      </div>
    </>
  );
}
