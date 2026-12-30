import { levelOf, LEVELS } from "@/lib/skills";

/** Шкала готовности: линейка 0–100, где видно и балл, и сколько осталось до следующего уровня. */
export function Scale({ value, label }: { value: number; label: string }) {
  const current = levelOf(value);
  return (
    <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${value} из 100, ${current}`} className="pt-9">
      <div className="relative">
        <div className="absolute bottom-full mb-1.5 -translate-x-1/2 text-lg font-semibold tabular-nums leading-none text-accent" style={{ left: `clamp(0.75rem, ${value}%, calc(100% - 0.75rem))` }}>
          {value}
        </div>
        <div className="grid h-9 grid-cols-5 overflow-hidden rounded-md bg-sunken">
          {LEVELS.map((l, i) => {
            const fill = Math.max(0, Math.min(100, (value - i * 20) * 5));
            return (
              <div key={l} className="relative border-r-2 border-surface last:border-0">
                <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${fill}%`, opacity: 0.45 + i * 0.1375 }} />
                <div
                  className="absolute inset-x-0 bottom-0 h-2"
                  style={{ background: "repeating-linear-gradient(to right, transparent 0 calc(25% - 1px), var(--surface) calc(25% - 1px) 25%)" }}
                />
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-5 text-xs text-muted" aria-hidden>
        {LEVELS.map((l) => (
          <span key={l} className={l === current ? "font-semibold text-ink" : "max-sm:invisible"}>{l}</span>
        ))}
      </div>
    </div>
  );
}
