export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
        <rect x="1" y="13" width="4" height="8" rx="1" fill="var(--accent)" opacity=".45" />
        <rect x="9" y="7" width="4" height="14" rx="1" fill="var(--accent)" opacity=".7" />
        <rect x="17" y="1" width="4" height="20" rx="1" fill="var(--accent)" />
      </svg>
      PrepAI
    </span>
  );
}
