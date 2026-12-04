import * as v from "valibot";
import { isKnownUnit, parseQuantity } from "./units";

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

type IngredientFields = { name: string; amount: string; unit: string };

// Amounts are single numbers and units come from the list, so every version can be compared in grams.
const ingredientForm = v.pipe(
  v.object({ name: v.string(), amount: v.string(), unit: v.string() }),
  v.check(
    (item: IngredientFields) => !item.unit || isKnownUnit(item.unit),
    (issue) => {
      const item = issue.input as IngredientFields;
      return `「${item.name}」の単位「${item.unit}」を一覧から選び直してください。`;
    }
  ),
  v.check(
    (item: IngredientFields) => {
      const typed = item.amount.normalize("NFKC").trim();
      return !typed || parseQuantity(typed) !== null;
    },
    (issue) => `「${(issue.input as IngredientFields).name}」の分量は「1と1/2」や「200」のように1つの数で書いてください。`
  )
);

// Only rows with a name are checked; empty rows are dropped on save.
export const recipeForm = v.object({
  title: filled("レシピのタイトルを入力してください。"),
  ingredients: v.array(ingredientForm),
});
