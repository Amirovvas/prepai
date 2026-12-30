"use client";

import { Moon, Sun } from "lucide-react";

export function setTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("prepai.theme", theme);
  } catch {
    // Выбор не сохранится, но тема переключится.
  }
}

export function ThemeToggle() {
  return (
    <button
      type="button"
      aria-label="Переключить светлую и тёмную тему"
      className="grid size-11 place-items-center rounded-md text-muted hover:bg-sunken hover:text-ink"
      onClick={() => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark")}
    >
      <Moon size={18} className="[[data-theme=dark]_&]:hidden" aria-hidden />
      <Sun size={18} className="hidden [[data-theme=dark]_&]:block" aria-hidden />
    </button>
  );
}
