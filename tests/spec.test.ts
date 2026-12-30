// Критерий К10 из SPEC.md. Ожидаемые числа посчитаны вручную: следующий уровень начинается с 21, 41, 61 и 81%.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as skills from "../lib/skills.ts";

test("К10. Сколько процентов осталось до следующего уровня", () => {
  const cases: [number, string, number][] = [
    [73, "Advanced", 8], // 81 − 73
    [0, "Basic", 21], // 21 − 0
    [20, "Basic", 1], // 21 − 20
    [21, "Intermediate", 20], // 41 − 21
    [40, "Intermediate", 1], // 41 − 40
    [55, "Good", 6], // 61 − 55
    [80, "Advanced", 1], // 81 − 80
  ];
  for (const [percent, level, left] of cases) assert.deepEqual(skills.toNextLevel(percent), { level, left }, `${percent}%`);
});

test("К10. На высшем уровне следующего нет", () => {
  assert.equal(skills.toNextLevel(81), null);
  assert.equal(skills.toNextLevel(100), null);
});
