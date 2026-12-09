import * as v from "valibot";

const nonBlankString = (message: string) => v.pipe(v.string(), v.trim(), v.minLength(1, message));

const LOGIN_REQUIRED_MESSAGE = "ユーザー名とパスワードを入力してください。";

export const loginSchema = v.object({
  username: nonBlankString(LOGIN_REQUIRED_MESSAGE),
  password: nonBlankString(LOGIN_REQUIRED_MESSAGE),
});

const SIGN_UP_REQUIRED_MESSAGE = "ユーザー名・メールアドレス・パスワードを入力してください。";

// Same limits as the API's register schema, so most mistakes are caught before sending.
export const signUpSchema = v.object({
  username: v.pipe(nonBlankString(SIGN_UP_REQUIRED_MESSAGE), v.regex(/^[^<>]*$/, "ユーザー名に「<」「>」は使えません。")),
  email: nonBlankString(SIGN_UP_REQUIRED_MESSAGE),
  password: v.pipe(nonBlankString(SIGN_UP_REQUIRED_MESSAGE), v.minLength(8, "パスワードは8文字以上にしてください。")),
});

// Amounts are saved as typed; ones that are not a number with a listed unit ("1〜2個") are
// kept as text and just left out of conversions and 塩分・糖質.
export const recipeSchema = v.object({
  title: nonBlankString("レシピのタイトルを入力してください。"),
});

export const kitchenSchema = v.object({
  name: nonBlankString("名前を入れてください。"),
});

export const proposalSchema = v.object({
  title: nonBlankString("何を変えたかを入力してください。"),
});

export const proposalCommentSchema = v.object({
  body: nonBlankString("コメントを入力してください。"),
});

export const MAX_BIO_LENGTH = 300;

// Blank is allowed: saving an empty bio clears it.
export const bioSchema = v.object({
  bio: v.pipe(v.string(), v.maxLength(MAX_BIO_LENGTH, `自己紹介は${MAX_BIO_LENGTH}文字以内にしてください。`)),
});
