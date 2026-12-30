import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, createTestStack, inputWithPlaceholder, loadFromApp, mount, React, serveApi } from "./support/app-harness.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");
const COMMENT_PLACEHOLDER = "例）砂糖はそのままにしてくれたら取り込みます";

const proposal = (id) => ({
  id, title: `提案${id}`, content: null, status: "open", created_at: "2026-12-01T00:00:00Z", source_recipe_id: "s", target_recipe_id: "t", source_title: null, target_title: null,
  proposer: { user_id: id, username: `user${id}`, avatar_url: null }, changes: null, nutrition: null, thread: [], permissions: { merge: false, close: false, comment: true },
});

test("送っていないコメントは、続けて開いた別の提案に引き継がれない", async () => {
  serveApi(({ path }) => ({ json: path === "/api/accounts/session" ? { user_id: 9, username: "mika", avatar_url: null } : { data: proposal(Number(path.split("/")[3])) } }));
  const stack = createTestStack({ index: () => null, proposal: loadFromApp("app/tabs/recipe/proposal/[prId].tsx").default }, "index");
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(stack.TestStack))));
  await act(() => stack.dispatch("PUSH", "proposal", { prId: "1" }));
  await act(() => inputWithPlaceholder(COMMENT_PLACEHOLDER).onChangeText("提案1の人だけへの返事"));
  // From another tab the router turns a push into NAVIGATE, which keeps the mounted screen and only changes its prId.
  await act(() => stack.dispatch("NAVIGATE", "proposal", { prId: "2" }));
  const draft = inputWithPlaceholder(COMMENT_PLACEHOLDER).value;
  const canComment = buttonLabelled("コメントする") !== undefined;
  await app.unmount();
  assert.deepEqual({ draft, canComment }, { draft: "", canComment: true });
});
