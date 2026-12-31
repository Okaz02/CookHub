import test from "node:test";
import assert from "node:assert/strict";
import { safeParse } from "valibot";
import { loadFromApp } from "./support/app-harness.mjs";

const { recipeSchema, signUpSchema } = loadFromApp("lib/form-schemas.ts");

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
  assert.deepEqual(signUpErrorsWith({ username: "ta\tro" }), ["ユーザー名に「<」「>」や見えない文字は使えません。"]);
  assert.deepEqual(signUpErrorsWith({ email: "taro" }), ["メールアドレスの形が正しくありません。"]);
  assert.deepEqual(signUpErrorsWith({ email: `${"a".repeat(250)}@example.com` }), ["メールアドレスは255文字以内にしてください。"]);
});

test("見えない文字や決まった名前は、API と同じくユーザー名に使えない", () => {
  for (const username of ["tanaka", "田中　太郎", "m%69ka", "x)tanaka", "José", "mika👩‍🍳", "🇯🇵❤️", "🏴\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}", "1️⃣", "⛹🏽‍♀️", "メ", "men", "...", "ジョン・スミス", " mika "]) {
    assert.deepEqual(signUpErrorsWith({ username }), [], username);
  }
  for (const username of ["me", "ME", " me ", ".", ".."]) {
    assert.deepEqual(signUpErrorsWith({ username }), ["このユーザー名は使えません。別の名前にしてください。"], username);
  }
  for (const username of [
    "ta<naka", "ta>naka", "tanaka\u200b", "\u202eakanat", "ta\u00adnaka", "ta\u2060naka", "ta\u3164naka", "ta\u2800naka", "ta\u00a0naka", "ta\u2003naka",
    "ta\u2028naka", "tanaka\ufe0f", "ta\u200dnaka", "ta\u{e0041}naka", "ta\u0085naka", "\ud800",
  ]) {
    assert.deepEqual(signUpErrorsWith({ username }), ["ユーザー名に「<」「>」や見えない文字は使えません。"], JSON.stringify(username));
  }
});

test("決まった名前と長さは、API と同じく全角や大文字をそろえてから比べる", () => {
  for (const username of ["ｍｅ", "ＭＥ", "Ｍe", "ⓜⓔ", "．", "．．", "․", "‥", " ｍｅ "]) {
    assert.deepEqual(signUpErrorsWith({ username }), ["このユーザー名は使えません。別の名前にしてください。"], username);
  }
  for (const username of ["ｍｅｎ", "Ｔａｒｏ", "…", "㍿タナカ", "㍿".repeat(63), "ｶﾞ".repeat(127)]) {
    assert.deepEqual(signUpErrorsWith({ username }), [], username);
  }
  for (const username of ["㍿".repeat(64), "ｶﾞ".repeat(128)]) {
    assert.deepEqual(signUpErrorsWith({ username }), ["ユーザー名は255文字以内にしてください。"], username);
  }
});

const recipeErrors = (ingredients, steps) => safeParse(recipeSchema, { title: "カレー", ingredients, steps, commit_message: "書いた" }).issues?.map((issue) => issue.message) ?? [];

test("書きかけの材料と手順は、黙って捨てずに理由を出す", () => {
  assert.deepEqual(recipeErrors([{ name: " ", amount: "200g" }], []), ["名前の無い材料があります。名前を入れるか、その行を消してください。"]);
  assert.deepEqual(recipeErrors([], [{ body: " ", image_url: "https://img.example.com/images/a.png" }]), ["写真だけの手順があります。文章を入れるか、写真を外してください。"]);
});

test("大きすぎる数と0で割る分数は断り、小数の桁が多いだけの分量は通す", () => {
  const amountErrors = (amount) => recipeErrors([{ name: "水", amount }], []);
  for (const amount of ["99999999g", "66.666666667g", "大さじ0.333333333", "1/2個", "1/08個", "少々"]) {
    assert.deepEqual(amountErrors(amount), [], amount);
  }
  for (const amount of ["100000000g", "大さじ１０００００００００", "100000000.5g", "1/0個", "1と1/00個"]) {
    assert.deepEqual(amountErrors(amount), ["材料の分量に使えない数があります。"], amount);
  }
});

test("材料と手順の行数は、保存される行だけを数える", () => {
  const ingredients = Array(200).fill({ name: "水", amount: "" });
  const steps = Array(200).fill({ body: "煮る", image_url: null });
  assert.deepEqual(recipeErrors([...ingredients, { name: " ", amount: "" }], [...steps, { body: " ", image_url: null }]), []);
  assert.deepEqual(recipeErrors([...ingredients, ingredients[0]], [...steps, steps[0]]), ["材料は200行までにしてください。", "手順は200行までにしてください。"]);
});
