import * as v from "valibot";

// The first problem's message, in the order the fields are declared; null when the input is fine.
export function formProblem(schema: v.GenericSchema, input: unknown): string | null {
  const result = v.safeParse(schema, input);
  return result.success ? null : result.issues[0].message;
}

const filled = (message: string) => v.pipe(v.string(), v.trim(), v.minLength(1, message));

const LOGIN_REQUIRED = "ユーザー名とパスワードを入力してください。";

export const loginSchema = v.object({
  username: filled(LOGIN_REQUIRED),
  password: filled(LOGIN_REQUIRED),
});

const SIGN_UP_REQUIRED = "ユーザー名・メールアドレス・パスワードを入力してください。";

// Same limits as the API's register schema, so most mistakes are caught before sending.
export const signUpSchema = v.object({
  username: v.pipe(filled(SIGN_UP_REQUIRED), v.regex(/^[^<>]*$/, "ユーザー名に「<」「>」は使えません。")),
  email: filled(SIGN_UP_REQUIRED),
  password: v.pipe(filled(SIGN_UP_REQUIRED), v.minLength(8, "パスワードは8文字以上にしてください。")),
});

// Amounts are saved as typed; ones that are not a number with a listed unit ("1〜2個") are
// kept as text and just left out of conversions and 塩分・糖質.
export const recipeSchema = v.object({
  title: filled("レシピのタイトルを入力してください。"),
});
