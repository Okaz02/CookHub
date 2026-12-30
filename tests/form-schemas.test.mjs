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

function signUpErrorsWith(fields) {
  const result = safeParse(signUpSchema, { username: "taro", email: "taro@example.com", password: "12345678", ...fields });
  return result.success ? [] : result.issues.map((issue) => issue.message);
}

test("登録の上限は API と同じで、超えたら送る前に理由を出す", () => {
  const passwordTooLong = ["パスワードが長すぎます。半角で72文字、日本語だけなら24文字までにしてください。"];
  assert.deepEqual(signUpErrorsWith({ password: "a".repeat(72) }), []);
  assert.deepEqual(signUpErrorsWith({ password: "あ".repeat(24) }), []);
  assert.deepEqual(signUpErrorsWith({ password: "a".repeat(73) }), passwordTooLong);
  assert.deepEqual(signUpErrorsWith({ password: "あ".repeat(25) }), passwordTooLong);
  assert.deepEqual(signUpErrorsWith({ username: "a".repeat(255) }), []);
  assert.deepEqual(signUpErrorsWith({ username: "a".repeat(256) }), ["ユーザー名は255文字以内にしてください。"]);
  assert.deepEqual(signUpErrorsWith({ username: "ta\tro" }), ["ユーザー名に「<」「>」や制御文字は使えません。"]);
  assert.deepEqual(signUpErrorsWith({ email: "taro" }), ["メールアドレスの形が正しくありません。"]);
  assert.deepEqual(signUpErrorsWith({ email: `${"a".repeat(250)}@example.com` }), ["メールアドレスは255文字以内にしてください。"]);
});
