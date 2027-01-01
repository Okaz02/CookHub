import test from "node:test";
import assert from "node:assert/strict";
import { loadFromApp, serveApi } from "./support/app-harness.mjs";

const { errorReason } = loadFromApp("lib/api.ts");
const { fetchHomeSections, saveRecipe, searchRecipes } = loadFromApp("lib/api-recipe.ts");
const { fetchFollowedUsers, fetchFollowers } = loadFromApp("lib/api-user.ts");

async function reasonFor(status, error) {
  serveApi(() => ({ status, json: { error } }));
  return errorReason(await fetchHomeSections({}).catch((failure) => failure));
}

test("失敗したときは、API が書いた理由をそのまま出す", async () => {
  const tooLarge = "画像が大きすぎます。縦横を小さくしてからもう一度お試しください";
  assert.equal(await reasonFor(413, tooLarge), tooLarge);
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
  assert.deepEqual(requests.map(({ headers }) => headers.get("Authorization")), ["Bearer token", "Bearer token", null]);
});

test("レシピの保存では、API が読まない registered を送らない", async () => {
  const requests = serveApi(() => ({ json: { data: { id: "AAAAAAAAAAAA" } } }));
  await saveRecipe({ id: null, title: "肉じゃが", ingredients: [{ id: null, name: "塩", amount: "少々", registered: true }] }, "token");
  assert.deepEqual(requests[0].body, { id: null, title: "肉じゃが", ingredients: [{ id: null, name: "塩", amount: "少々" }] });
});
