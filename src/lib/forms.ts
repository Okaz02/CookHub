import * as v from "valibot";
import { isReadableAmount } from "./units";

// The first problem's message, in the order the fields are declared; null when the input is fine.
export function formProblem(schema: v.GenericSchema, input: unknown): string | null {
  const result = v.safeParse(schema, input);
  return result.success ? null : result.issues[0].message;
}

const filled = (message: string) => v.pipe(v.string(), v.trim(), v.minLength(1, message));

const LOGIN_REQUIRED = "ユーザー名とパスワードを入力してください。";

export const loginForm = v.object({
  username: filled(LOGIN_REQUIRED),
  password: filled(LOGIN_REQUIRED),
});

const SIGN_UP_REQUIRED = "ユーザー名・メールアドレス・パスワードを入力してください。";

// Same limits as the API's register schema, so most mistakes are caught before sending.
export const signUpForm = v.object({
  username: v.pipe(filled(SIGN_UP_REQUIRED), v.regex(/^[^<>]*$/, "ユーザー名に「<」「>」は使えません。")),
  email: filled(SIGN_UP_REQUIRED),
  password: v.pipe(filled(SIGN_UP_REQUIRED), v.minLength(8, "パスワードは8文字以上にしてください。")),
});

type IngredientFields = { name: string; amount: string };

// The amount is typed as one text ("200g", "大さじ1", "少々"). It must be one quantity with a unit
// from the list, so every version can be compared in grams.
const ingredientForm = v.pipe(
  v.object({ name: v.string(), amount: v.string() }),
  v.check(
    (item: IngredientFields) => isReadableAmount(item.amount),
    (issue) => {
      const item = issue.input as IngredientFields;
      return `「${item.name}」の分量「${item.amount}」が読めません。「200g」「大さじ1」「少々」のように書いてください。`;
    }
  )
);

// Only rows with a name are checked; empty rows are dropped on save.
export const recipeForm = v.object({
  title: filled("レシピのタイトルを入力してください。"),
  ingredients: v.array(ingredientForm),
});
