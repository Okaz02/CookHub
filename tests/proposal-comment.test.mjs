import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, createTestStack, inputWithPlaceholder, loadFromApp, mount, mountedProps, React, serveApi } from "./support/app-harness.mjs";
import { OTHER_USER, proposalDetail, VIEWER } from "./support/recipe-screen.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");
const COMMENT_PLACEHOLDER = "例）砂糖はそのままにしてくれたら取り込みます";

test("送っていないコメントは、続けて開いた別の提案に引き継がれない", async () => {
  serveApi(({ path }) => ({ json: path === "/api/accounts/session" ? VIEWER : { data: proposalDetail({ id: Number(path.split("/")[3]) }) } }));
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

test("続けて送ったコメントは、先の読み直しの答えがあとから届いても消えない", async () => {
  const thread = [];
  const waitingAnswers = [];
  serveApi(({ method, path, body }) => {
    if (path === "/api/accounts/session") return { json: VIEWER };
    if (method === "POST") {
      const comment = { id: thread.length + 1, body: body.body, author: OTHER_USER, created_at: "2026-12-01T00:00:00Z" };
      thread.push({ kind: "comment", occurred_at: comment.created_at, comment });
      return { status: 201, json: { data: comment } };
    }
    const answer = { json: { data: proposalDetail({ thread: [...thread] }) } };
    return thread.length === 0 ? answer : new Promise((resolve) => { waitingAnswers.push(() => resolve(answer)); });
  });
  const stack = createTestStack({ proposal: loadFromApp("app/tabs/recipe/proposal/[prId].tsx").default }, "proposal", { prId: "1" });
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(stack.TestStack))));
  for (const text of ["塩を減らしました", "写真も足しました"]) {
    await act(() => inputWithPlaceholder(COMMENT_PLACEHOLDER).onChangeText(text));
    await act(() => buttonLabelled("コメントする").onPress());
  }
  const [answerFirstReload, answerSecondReload] = waitingAnswers;
  await act(() => answerSecondReload());
  await act(() => answerFirstReload());
  const shownComments = mountedProps("Text").map(({ children }) => children).filter((text) => thread.some(({ comment }) => comment.body === text));
  await app.unmount();
  assert.deepEqual(shownComments, ["塩を減らしました", "写真も足しました"]);
});
