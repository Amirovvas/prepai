// Формы данных, которые отдаёт сервер из папки backend.
export type Difficulty = "Easy" | "Medium" | "Hard";
export type Skill = { id: string; name: string; group: string };
export type Page<T> = { items: T[]; page: number; pages: number; total: number };

export type User = { id: string; email: string; name: string | null; role: string | null; createdAt: string };

export type Topic = { topic: string; total: number };
export type Question = { id: string; topic: string; prompt: string };
export type Feedback = { found: string[]; missed: string[]; errors: string[]; comment: string };
/** score и feedback пустые, пока AI не проверил ответ. */
export type Answer = { id: string; questionId: string; topic: string; prompt: string; text: string; score: number | null; feedback: Feedback | null; at: string };

export type TestCase = { args: unknown[]; expected: unknown };
export type TaskStatus = "new" | "tried" | "solved";
export type TaskRow = { id: string; title: string; topic: string; difficulty: Difficulty; status: TaskStatus };
export type Task = Omit<TaskRow, "status"> & {
  description: string;
  fn: string;
  starter: string;
  /** Первые два теста показываются как примеры. */
  tests: TestCase[];
};
export type Solution = { solution: string; time: string; space: string };
export type CodeReview = { time: string; space: string; sure: boolean; explanation: string; improvements: string[] };
export type Attempt = { id: string; taskId: string; title: string; code: string; passed: number; total: number; review: CodeReview | null; at: string };

export type InterviewItem = {
  prompt: string;
  answer?: string;
  followUp?: string;
  followAnswer?: string;
  // Приходят только после окончания интервью.
  model?: string;
  score?: number;
  missed?: string[];
  comment?: string;
};
export type InterviewReport = {
  overall: number;
  technical: number;
  problemSolving: number;
  communication: number;
  strengths: string[];
  weaknesses: string[];
  tips: string[];
};
export type Interview = {
  id: string;
  role: string;
  items: InterviewItem[];
  /** Номер ответа: защищает от двойной отправки. */
  step: number;
  question: number;
  questions: number;
  completedAt: string | null;
  report: InterviewReport | null;
};
export type InterviewRow = { id: string; role: string; overall: number; completedAt: string };

export type ResumeRow = { id: string; fileName: string; role: string; score: number; at: string };
export type Resume = ResumeRow & {
  sections: { id: "structure" | "skills" | "projects" | "experience" | "ats"; score: number | null; note: string }[];
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  missing: string[];
  examples: { before: string; after: string }[];
  match: { percent: number; have: { name: string; quote: string }[]; lack: string[]; study: string[] } | null;
};

export type SkillStat = { id: string; percent: number | null; level: string | null; scores: number[]; questions: number; tasks: number; lastAt: string | null };
export type Part = "knowledge" | "algorithms" | "interview";
export type ActivityRow = { type: "answer" | "attempt" | "interview" | "resume"; id: string; target: string; title: string; result: number | null; of: number; at: string };
export type Progress = {
  readiness: { score: number | null; parts: Record<Part, number | null>; weights: Record<Part, number> };
  tasks: { solved: number; total: number };
  interviews: number;
  resume: number | null;
  skills: SkillStat[];
  weakest: { id: string; percent: number }[];
  activity: ActivityRow[];
};

export type PlanStep = { id: string; week: number; done: boolean } & (
  | { type: "topic"; target: string; percent: number | null; questions: number }
  | { type: "task"; target: string; title: string; difficulty: Difficulty }
  | { type: "resume" }
  | { type: "interview" }
);
export type Plan = { role: string | null; done: number; total: number; steps: PlanStep[]; createdAt: string };

export type Message = { id: string; author: "user" | "ai"; text: string; at: string };
