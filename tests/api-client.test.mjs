import test from "node:test";
import assert from "node:assert/strict";
import { loadFromApp, serveApi } from "./support/app-harness.mjs";

const { errorReason, fetchApiData } = loadFromApp("lib/api.ts");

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
