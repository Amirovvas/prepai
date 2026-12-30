import type { Skill } from "./types";

const groups: Record<string, [string, string][]> = {
  Frontend: [
    ["html", "HTML"], ["css", "CSS"], ["javascript", "JavaScript"],
    ["typescript", "TypeScript"], ["react", "React"], ["nextjs", "Next.js"],
  ],
  Backend: [
    ["nodejs", "Node.js"], ["express", "Express.js"], ["rest", "REST API"],
    ["auth", "Authentication"], ["sql", "SQL"], ["postgresql", "PostgreSQL"],
    ["db-design", "Database Design"],
  ],
  "Real-time": [["websocket", "WebSocket"], ["socketio", "Socket.IO"]],
  Infrastructure: [
    ["docker", "Docker"], ["compose", "Docker Compose"], ["linux", "Linux"],
    ["aws", "AWS Fundamentals"],
  ],
  "Computer Science": [
    ["algorithms", "Algorithms"], ["data-structures", "Data Structures"],
    ["time-complexity", "Time Complexity"], ["space-complexity", "Space Complexity"],
    ["git", "Git"],
  ],
};

export const SKILL_GROUPS = Object.keys(groups);

export const SKILLS: Skill[] = Object.entries(groups).flatMap(([group, items]) =>
  items.map(([id, name]) => ({ id, name, group })),
);

export const skillName = (id: string) => SKILLS.find((s) => s.id === id)?.name ?? id;

export const ROLES: { name: string; skills: string[] }[] = [
  { name: "Junior Full-Stack Developer", skills: ["javascript", "react", "nodejs", "sql", "rest", "typescript"] },
  { name: "Junior Frontend Developer", skills: ["javascript", "typescript", "react", "git"] },
  { name: "Junior React Developer", skills: ["react", "javascript", "typescript", "git"] },
  { name: "Junior Backend Developer (Node.js)", skills: ["nodejs", "rest", "sql", "javascript", "git"] },
  { name: "Junior Next.js Developer", skills: ["nextjs", "react", "typescript", "javascript", "rest"] },
];

/** Меньше трёх оценок по теме: честный процент посчитать нельзя. */
export const MIN_SCORES = 3;
export const LEVELS = ["Beginner", "Basic", "Intermediate", "Good", "Advanced"];
/** Уровень по баллу 0–100: каждые 20 баллов следующий. */
export const levelOf = (value: number) => LEVELS[Math.max(0, Math.ceil(value / 20) - 1)];

/** Следующий уровень и сколько процентов до него. Уровни начинаются с 21, 41, 61 и 81%. На высшем уровне null. */
export function toNextLevel(percent: number): { level: string; left: number } | null {
  const next = LEVELS.indexOf(levelOf(percent)) + 1;
  return next < LEVELS.length ? { level: LEVELS[next], left: next * 20 + 1 - percent } : null;
}

/** Где тренировать навык. null: заданий по нему пока нет. */
export const practiceHref = (skill: string, topics: { topic: string }[]) =>
  skill === "algorithms" ? "/challenges" : topics.some((t) => t.topic === skill) ? `/knowledge/${skill}` : null;
