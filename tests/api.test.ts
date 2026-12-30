import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { fromRow } from "../lib/activity.ts";
import { api, ApiError, ME, peek, preload, refresh, setData, signIn } from "../lib/api.ts";
import { levelOf } from "../lib/skills.ts";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const answer = (status: number, body: string) => { globalThis.fetch = async () => new Response(status === 204 ? null : body, { status }); };
const fails = (status: number, message: RegExp) => (e: unknown) => e instanceof ApiError && e.status === status && message.test(e.message);

test("ответ сервера и пустой ответ", async () => {
  answer(200, '{"a":1}');
  assert.deepEqual(await api("/x"), { a: 1 });
  answer(204, "");
  assert.equal(await api("/x", "DELETE"), undefined);
});

test("сервер выключен или прислал не JSON: понятный текст", async () => {
  answer(500, "Internal Server Error");
  await assert.rejects(api("/x"), fails(0, /Сервер не отвечает/));
  globalThis.fetch = async () => { throw new TypeError("fetch failed"); };
  await assert.rejects(api("/x"), fails(0, /Сервер не отвечает/));
});

test("ошибки полей доходят до формы", async () => {
  answer(400, '{"error":"Проверьте поля формы","fields":{"email":"Занят"}}');
  await assert.rejects(api("/x", "POST", {}), (e) => fails(400, /поля/)(e) && (e as ApiError).fields.email === "Занят");
});

test("вход закончился: данные аккаунта стираются", async () => {
  signIn({ id: "1" });
  setData("/api/progress", { secret: true });
  answer(401, '{"error":"Войдите в аккаунт"}');
  await refresh("/api/progress");
  assert.equal(peek("/api/progress"), undefined);
  assert.deepEqual(peek(ME), { user: null });
});

test("неверный пароль при входе не считается выходом", async () => {
  signIn({ id: "1" });
  answer(401, '{"error":"Неверный email или пароль"}');
  await assert.rejects(api("/api/auth/login", "POST", {}), fails(401, /Неверный/));
  assert.deepEqual(peek(ME), { user: { id: "1" } });
});

test("медленный старый ответ не затирает новые данные", async () => {
  let finish!: (r: Response) => void;
  globalThis.fetch = () => new Promise((r) => { finish = r; });
  const old = refresh("/slow");
  setData("/slow", "новое");
  finish(new Response('"старое"'));
  await old;
  assert.equal(peek("/slow"), "новое");
});

test("при ошибке обновления старые данные остаются", async () => {
  setData("/keep", 1);
  answer(500, '{"error":"Ошибка"}');
  await refresh("/keep");
  assert.equal(peek("/keep"), 1);
});

test("история: подписи и ссылки", () => {
  const row = { id: "1", target: "sum-pair", title: "Т", of: 6, at: "2026-01-01" };
  assert.deepEqual([6, 4].map((result) => fromRow({ ...row, type: "attempt", result }).result), ["Решена", "4 из 6 тестов"]);
  assert.equal(fromRow({ ...row, type: "answer", result: null }).result, "Без оценки");
  assert.equal(fromRow({ ...row, type: "resume", target: "r1", result: 70 }).href, "/resume?id=r1");
});

test("границы уровней", () => {
  assert.deepEqual([0, 20, 21, 40, 41, 60, 61, 80, 81, 100].map(levelOf), [
    "Beginner", "Beginner", "Basic", "Basic", "Intermediate", "Intermediate", "Good", "Good", "Advanced", "Advanced",
  ]);
});

test("предзагрузка: свежее не грузится снова, после изменения грузится", async () => {
  let loads = 0;
  globalThis.fetch = async () => { loads++; return new Response("1"); };
  preload("/fresh"); preload("/fresh");
  await new Promise((r) => setTimeout(r, 5));
  preload("/fresh");
  assert.equal(loads, 1);
  await api("/change", "POST", {});
  preload("/fresh");
  assert.equal(loads, 3);
});
