import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, inputWithPlaceholder, loadFromApp, mountedProps, pageText, platform } from "./support/app-harness.mjs";

process.env.EXPO_PUBLIC_IMAGE_BASE_URL = "https://img.example.com";
const { openRecipeScreen, OTHER_USER, recipePage, VIEWER } = await import("./support/recipe-screen.mjs");
const { colors } = loadFromApp("theme.ts");

const REPORTS = "/api/recipes/r/cooking-reports";
const PHOTO = "https://img.example.com/images/9/3f2b8c1e-5d4a-4b6f-9c0d-1a2b3c4d5e6f.jpg";
const REMARK = "じゃがいもが甘くて、家族に好評でした";
const OWNER = { admin: true, push: true, pull: true, member: true };

const report = (id, changes = {}) => ({
  id, body: `報告${id}`, image_url: null, created_at: new Date(Date.now() - 3_600_000).toISOString(), author: OTHER_USER, permissions: { delete: false }, ...changes,
});

// Keeps the reports the way the API does: the newest first, and their number on the recipe page.
function serveReports(reports, fields = {}) {
  const server = { reports, refusal: null };
  server.answer = ({ method, path, searchParams, body }) => {
    if (path === "/api/uploads/images") return { status: 201, json: { data: { url: PHOTO } } };
    if (!path.startsWith(REPORTS)) return { json: { data: recipePage({ cooking_reports_count: server.reports.length, ...fields }) } };
    if (method !== "GET" && server.refusal) return server.refusal;
    if (method === "POST") {
      const sent = report(100, { body: body.body.trim() || null, image_url: body.image_url, author: VIEWER, permissions: { delete: true } });
      server.reports = [sent, ...server.reports];
      return { status: 201, json: { data: sent } };
    }
    if (method === "DELETE") {
      const deletedId = Number(path.split("/").at(-1));
      server.reports = server.reports.filter(({ id }) => id !== deletedId);
      return { json: { data: { id: deletedId } } };
    }
    const offset = Number(searchParams.get("offset") ?? 0);
    const end = offset + Number(searchParams.get("limit") ?? 30);
    return { json: { data: server.reports.slice(offset, end), has_more: server.reports.length > end } };
  };
  return server;
}

async function openRecipe(t, server, params) {
  platform.toasts.length = 0;
  platform.scrolledOffsets.length = 0;
  const { app, requests } = await openRecipeScreen(server.answer, params);
  t.after(() => app.unmount());
  return (method) => requests.filter((request) => request.method === method && request.path.startsWith(REPORTS));
}

const press = (label) => act(() => buttonLabelled(label).onPress());
const writeRemark = (text) => act(() => inputWithPlaceholder(REMARK).onChangeText(text));
const shownReports = () => mountedProps("FlatList")[0].data.map(({ key }) => key);
const shownPhotos = () => mountedProps("Image").map(({ source }) => source?.uri).filter(Boolean);

test("報告の数をタブに出し、報告はタブを開いてから読む", async (t) => {
  const requested = await openRecipe(t, serveReports([report(2, { image_url: PHOTO }), report(1, { body: null, image_url: PHOTO })]));
  assert.deepEqual([buttonLabelled("作った報告 2") !== undefined, requested("GET").length], [true, 0]);
  await press("作った報告 2");
  assert.deepEqual([shownReports(), shownPhotos(), requested("GET").length], [["2", "1"], [PHOTO, PHOTO], 1]);
  assert.match(pageText(), /ken ・ 1時間前報告2ken ・ 1時間前$/);
  const openedPages = [];
  platform.router.push = (href) => openedPages.push(href);
  await press("ken");
  assert.deepEqual(openedPages, [{ pathname: "/tabs/user/[username]", params: { username: "ken" } }]);
});

test("自分のレシピでは報告を読むだけで、報告する欄もボタンも出さない", async (t) => {
  await openRecipe(t, serveReports([], { owner: VIEWER, permissions: OWNER }));
  assert.equal(buttonLabelled("作った報告をする"), undefined);
  await press("作った報告");
  assert.deepEqual([inputWithPlaceholder(REMARK), buttonLabelled("報告する")], [undefined, undefined]);
  assert.match(pageText(), /まだ報告はありません$/);
});

test("レシピの最後のボタンを押すと報告する欄のところまで動き、読み込むあいだもそこにとどまる", async (t) => {
  const server = serveReports([]);
  const answerNow = server.answer;
  let finishLoading;
  server.answer = (request) => (request.path === REPORTS ? new Promise((resolve) => { finishLoading = () => resolve(answerNow(request)); }) : answerNow(request));
  await openRecipe(t, server);
  await act(() => mountedProps("View").find(({ onLayout }) => onLayout).onLayout({ nativeEvent: { layout: { y: 320 } } }));
  await press("作った報告をする");
  const fillsWindow = () => mountedProps("View").some(({ style }) => platform.StyleSheet.flatten(style)?.minHeight === platform.useWindowDimensions().height);
  assert.deepEqual([inputWithPlaceholder(REMARK) !== undefined, platform.scrolledOffsets, fillsWindow()], [true, [340], true]);
  await act(() => finishLoading());
  assert.deepEqual([fillsWindow(), pageText().endsWith("まだ報告はありません")], [false, true]);
});

test("ひとことだけで送れて、送ったものがすぐ並び、欄は空に戻る", async (t) => {
  const requested = await openRecipe(t, serveReports([report(1)]));
  await press("作った報告 1");
  await writeRemark("甘くておいしかったです");
  await press("報告する");
  assert.deepEqual(requested("POST").map(({ body }) => body), [{ body: "甘くておいしかったです", image_url: null }]);
  assert.deepEqual([shownReports(), inputWithPlaceholder(REMARK).value, buttonLabelled("作った報告 2") !== undefined], [["100", "1"], "", true]);
});

test("写真だけでも送れて、写真を送り終わるまでは報告できない", async (t) => {
  const requested = await openRecipe(t, serveReports([]));
  await press("作った報告");
  let finishReading;
  const apiFetch = globalThis.fetch;
  globalThis.fetch = () => new Promise((resolve) => { finishReading = () => resolve(new Response(new Blob(["0"], { type: "image/jpeg" }))); });
  platform.imageLibrary.pick = async () => ({ canceled: false, assets: [{ uri: "file:///photo.jpg" }] });
  platform.Platform.OS = "ios";
  t.after(() => {
    globalThis.fetch = apiFetch;
    platform.Platform.OS = "web";
  });
  await act(() => void buttonLabelled("写真").onPress());
  const isBlockedWhileSending = buttonLabelled("報告する").disabled;
  await act(() => finishReading());
  await press("報告する");
  assert.deepEqual([isBlockedWhileSending, requested("POST").map(({ body }) => body), shownPhotos()], [true, [{ body: "", image_url: PHOTO }], [PHOTO]]);
  assert.equal(buttonLabelled("写真を外す"), undefined);
});

test("何も入れていなければ、送らずに理由を出す", async (t) => {
  const requested = await openRecipe(t, serveReports([]));
  await press("作った報告");
  await writeRemark("  ");
  await press("報告する");
  assert.deepEqual([requested("POST").length, platform.toasts.map(({ message }) => message)], [0, ["写真かひとことを入れてください。"]]);
  const remarkBox = mountedProps("View").find(({ children }) => [children].flat().some((child) => child?.props?.placeholder === REMARK));
  assert.notEqual(platform.StyleSheet.flatten(remarkBox.style).borderColor, colors.error, "写真だけでもよいので、文字の欄だけを赤くしない");
});

test("送れなかったときも、ほかのタブに移っても、書いたものは残る", async (t) => {
  const server = serveReports([]);
  await openRecipe(t, server);
  await press("作った報告");
  await writeRemark("甘くておいしかったです");
  server.refusal = { status: 429, json: { error: "送る回数が多すぎます" } };
  await press("報告する");
  assert.deepEqual(platform.toasts.map(({ message, description }) => [message, description]), [["報告を送れませんでした。", "送る回数が多すぎます"]]);
  await press("変更履歴");
  await press("作った報告");
  assert.equal(inputWithPlaceholder(REMARK).value, "甘くておいしかったです");
});

test("消せる報告にだけ削除ボタンを出し、確かめてから消す", async (t) => {
  const requested = await openRecipe(t, serveReports([report(2, { author: VIEWER, permissions: { delete: true } }), report(1)]));
  await press("作った報告 2");
  assert.equal(mountedProps("Pressable").filter((props) => props.accessibilityLabel === "削除").length, 1);
  globalThis.confirm = () => false;
  await press("削除");
  assert.equal(requested("DELETE").length, 0);
  globalThis.confirm = () => true;
  await press("削除");
  assert.deepEqual([requested("DELETE").map(({ path }) => path), shownReports(), buttonLabelled("作った報告 1") !== undefined], [[`${REPORTS}/2`], ["1"], true]);
});

test("消せなかったら理由を出し、報告は残す", async (t) => {
  const server = serveReports([report(1, { permissions: { delete: true } })]);
  await openRecipe(t, server);
  await press("作った報告 1");
  globalThis.confirm = () => true;
  server.refusal = { status: 500, json: { error: "down" } };
  await press("削除");
  assert.deepEqual([platform.toasts.map(({ message }) => message), shownReports(), buttonLabelled("削除").disabled], [["報告を削除できませんでした。"], ["1"], false]);
});

test("通知から開くと報告のタブが開いていて、下まで進むと続きを読む", async (t) => {
  const requested = await openRecipe(t, serveReports(Array.from({ length: 40 }, (_, index) => report(40 - index))), { tab: "cookingReports" });
  const lengths = [shownReports().length];
  await act(() => mountedProps("FlatList")[0].onEndReached());
  lengths.push(shownReports().length);
  assert.deepEqual([lengths, requested("GET").map(({ searchParams }) => searchParams.get("offset")), mountedProps("FlatList")[0].onEndReached], [[30, 40], [null, "30"], undefined]);
});
