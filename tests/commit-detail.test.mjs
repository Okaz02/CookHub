import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, createTestStack, loadFromApp, mount, platform, React, serveApi } from "./support/app-harness.mjs";
import { OTHER_USER, VIEWER } from "./support/recipe-screen.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");
const CommitDetail = loadFromApp("app/tabs/(opened)/recipe/[id]/commits/[commitId].tsx").default;

const SNAPSHOT = { title: "カレー", description: null, thumbnail: null, servings: 2, tools: [], ingredients: [], steps: [] };

async function openCommit(permissions) {
  const commit = { sha: "v1", message: "甘くした", author: OTHER_USER, date: "2026-12-01T00:00:00Z", changes: [], nutrition: null, snapshot: SNAPSHOT, permissions };
  const requests = serveApi(({ path, method }) => {
    if (path === "/api/accounts/session") return { json: VIEWER };
    return { json: { data: method === "POST" ? { id: "arranged" } : commit } };
  });
  const stack = createTestStack({ commit: CommitDetail }, "commit", { id: "r", commitId: "v1" });
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(stack.TestStack))));
  return { app, requests };
}

test("関係のない人は、開いた版からアレンジを作れる", async () => {
  const openedEditors = [];
  platform.router.push = ({ params }) => openedEditors.push(params.id);
  const { app, requests } = await openCommit({ admin: false, push: false, pull: true, member: false });
  const canRestore = buttonLabelled("この時点の作り方に戻す") !== undefined;
  await act(() => buttonLabelled("この版をアレンジ").onPress());
  await app.unmount();
  assert.deepEqual(requests.filter(({ method }) => method === "POST").map(({ path }) => path), ["/api/recipes/r/commits/v1/fork"]);
  assert.deepEqual([canRestore, openedEditors], [false, ["arranged"]]);
});

test("メンバーには「この版をアレンジ」を出さず、元に戻すボタンを出す", async () => {
  const { app } = await openCommit({ admin: true, push: true, pull: true, member: true });
  const shown = { arrange: buttonLabelled("この版をアレンジ") !== undefined, restore: buttonLabelled("この時点の作り方に戻す") !== undefined };
  await app.unmount();
  assert.deepEqual(shown, { arrange: false, restore: true });
});
