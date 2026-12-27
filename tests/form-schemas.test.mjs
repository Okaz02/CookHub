import test from "node:test";
import assert from "node:assert/strict";
import { safeParse } from "valibot";
import { signUpSchema } from "../src/lib/form-schemas.ts";

function signUpErrors(password) {
  const result = safeParse(signUpSchema, { username: "taro", email: "taro@example.com", password });
  return result.success ? [] : result.issues.map((issue) => issue.message);
}

test("パスワードの長さは、API と同じく空白も数える", () => {
  assert.deepEqual(signUpErrors(" 1234567"), []);
  assert.deepEqual(signUpErrors("1234567 "), []);
});

test("短いパスワードと空のパスワードは弾く", () => {
  assert.deepEqual(signUpErrors("1234567"), ["パスワードは8文字以上にしてください。"]);
  assert.ok(signUpErrors("").includes("ユーザー名・メールアドレス・パスワードを入力してください。"));
  assert.ok(signUpErrors("        ").includes("ユーザー名・メールアドレス・パスワードを入力してください。"));
});
