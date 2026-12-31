import test from "node:test";
import assert from "node:assert/strict";
import { loadFromApp, serveApi } from "./support/app-harness.mjs";

const { errorReason, fetchApiData } = loadFromApp("lib/api.ts");
const { saveRecipe, searchRecipes } = loadFromApp("lib/api-recipe.ts");
const { fetchFollowedUsers, fetchFollowers } = loadFromApp("lib/api-user.ts");

async function reasonFor(status, error) {
  serveApi(() => ({ status, json: { error } }));
  return errorReason(await fetchApiData("/api/recipes/home").catch((failure) => failure));
}

test("大きすぎて断られたときは、API の英語の文ではなく日本語の理由を出す", async () => {
  assert.equal(await reasonFor(413, "request entity too large"), "送るデータが大きすぎます。写真や文章を小さくしてください。");
});

test("ほかの失敗は、API が書いた理由をそのまま出す", async () => {
  assert.equal(await reasonFor(415, "JPEG / PNG / GIF / WebP の画像を選んでください"), "JPEG / PNG / GIF / WebP の画像を選んでください");
});

test("カンマの入った器具の名前は、1つの器具として検索に送る", async () => {
  const requests = serveApi(() => ({ json: { data: { recipes: [], users: [] } } }));
  await searchRecipes({ searchText: "", tools: ["鍋,大", "IH"], servings: 2 }, {});
  assert.deepEqual([...requests[0].searchParams], [["tool", "鍋,大"], ["tool", "IH"], ["servings", "2"]]);
});

test("フォロワーとフォロー中の一覧は、ログイン中ならだれが読んだかを伝える", async () => {
  const requests = serveApi(() => ({ json: { data: [] } }));
  await fetchFollowers("tanaka", {}, "token");
  await fetchFollowedUsers("tanaka", {}, "token");
  await fetchFollowers("tanaka", {});
  assert.deepEqual(requests.map(({ headers }) => headers.Authorization), ["Bearer token", "Bearer token", undefined]);
});

test("レシピの保存では、API が読まない registered を送らない", async () => {
  const requests = serveApi(() => ({ json: { data: { id: "AAAAAAAAAAAA" } } }));
  await saveRecipe({ id: null, title: "肉じゃが", ingredients: [{ id: null, name: "塩", amount: "少々", registered: true }] }, "token");
  assert.deepEqual(requests[0].body, { id: null, title: "肉じゃが", ingredients: [{ id: null, name: "塩", amount: "少々" }] });
});
