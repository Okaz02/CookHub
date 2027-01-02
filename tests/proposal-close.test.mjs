import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, createTestStack, loadFromApp, mount, React, serveApi } from "./support/app-harness.mjs";
import { proposalDetail, VIEWER } from "./support/recipe-screen.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");

test("見送ろうとした提案がもう対応済みなら、今の状態を読み直す", async () => {
  let isAnswered = false;
  serveApi(({ method, path }) => {
    if (path === "/api/accounts/session") return { json: VIEWER };
    if (method === "POST") {
      isAnswered = true;
      return { status: 409, json: { error: "このプルリクエストは既に対応済みです" } };
    }
    return { json: { data: proposalDetail({ status: isAnswered ? "merged" : "open", permissions: { merge: !isAnswered, close: !isAnswered, comment: true } }) } };
  });
  globalThis.confirm = () => true;
  const stack = createTestStack({ proposal: loadFromApp("app/tabs/(opened)/recipe/proposal/[prId].tsx").default }, "proposal", { prId: "1" });
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(stack.TestStack))));
  await act(() => buttonLabelled("見送る").onPress());
  const isButtonLeft = buttonLabelled("見送る") !== undefined;
  await app.unmount();
  assert.deepEqual({ isAnswered, isButtonLeft }, { isAnswered: true, isButtonLeft: false });
});
