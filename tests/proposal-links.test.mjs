import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, createTestStack, loadFromApp, mount, platform, React, serveApi } from "./support/app-harness.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");

async function pathsOpenedFrom(recipes) {
  serveApi(({ path }) =>
    path === "/api/accounts/session"
      ? { json: { user_id: 9, username: "mika", avatar_url: null } }
      : { json: { data: {
          id: 1, title: "提案", content: null, status: "closed", created_at: "2026-12-01T00:00:00Z", ...recipes,
          proposer: { user_id: 2, username: "ken", avatar_url: null }, changes: null, nutrition: null, thread: [], permissions: { merge: false, close: false, comment: true },
        } } }
  );
  const openedPaths = [];
  platform.router.push = (path) => openedPaths.push(path);
  const stack = createTestStack({ proposal: loadFromApp("app/tabs/recipe/proposal/[prId].tsx").default }, "proposal", { prId: "1" });
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(stack.TestStack))));
  for (const label of ["提案のもとになったアレンジ", "取り込み先のレシピ"]) {
    const link = buttonLabelled(label);
    if (!link.disabled) await act(() => link.onPress());
  }
  await app.unmount();
  return openedPaths;
}

test("見られるアレンジと取り込み先は、提案から開ける", async () => {
  assert.deepEqual(await pathsOpenedFrom({ source_recipe_id: "s", source_title: "減塩カレー", target_recipe_id: "t", target_title: "カレー" }), ["/tabs/recipe/s", "/tabs/recipe/t"]);
});

test("見られないアレンジと取り込み先は、押しても開かない", async () => {
  assert.deepEqual(await pathsOpenedFrom({ source_recipe_id: null, source_title: null, target_recipe_id: "t", target_title: null }), []);
});
