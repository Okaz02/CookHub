import * as v from "valibot";

// The API refuses anything longer, and only says that something was wrong.
export const MAX_NAME_LENGTH = 255;
export const MAX_AMOUNT_LENGTH = 50;
export const MAX_TOOL_NAME_LENGTH = 100;
export const MAX_TOOLS = 30;
export const MAX_RECIPE_LINES = 200;
export const MAX_SEARCH_LENGTH = 100;
export const MAX_COMMENT_LENGTH = 2000;
export const MAX_COOKING_REPORT_LENGTH = 500;
// The API counts 65535 bytes, and a character takes at most 3 of them per unit of length.
export const MAX_TEXT_LENGTH = 21845;

const nonBlankString = (message: string) => v.pipe(v.string(), v.trim(), v.minLength(1, message));

const LOGIN_REQUIRED_MESSAGE = "ユーザー名とパスワードを入力してください。";

export const loginSchema = v.object({
  username: nonBlankString(LOGIN_REQUIRED_MESSAGE),
  password: nonBlankString(LOGIN_REQUIRED_MESSAGE),
});

const SIGN_UP_REQUIRED_MESSAGE = "ユーザー名・メールアドレス・パスワードを入力してください。";

const emailAddress = (requiredMessage: string) =>
  v.pipe(nonBlankString(requiredMessage), v.maxLength(MAX_NAME_LENGTH, `メールアドレスは${MAX_NAME_LENGTH}文字以内にしてください。`), v.email("メールアドレスの形が正しくありません。"));

const newPassword = (requiredMessage: string) =>
  v.pipe(v.string(), v.regex(/\S/, requiredMessage), v.minLength(8, "パスワードは8文字以上にしてください。"), v.maxBytes(72, "パスワードが長すぎます。半角で72文字、日本語だけなら24文字までにしてください。"));

const EMOJI_SEQUENCES = new RegExp(v.EMOJI_REGEX.source.slice(1, -1), "gu");
const INVISIBLE_CHARACTER = /[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Default_Ignorable_Code_Point}\u2800]|(?![ \u3000])\p{Z}/u;
const RESERVED_USERNAMES = ["me", ".", ".."];
const comparableUsername = (username: string) => username.normalize("NFKC").toUpperCase().toLowerCase();

// Same limits as the API's register schema, so most mistakes are caught before sending.
export const signUpSchema = v.object({
  username: v.pipe(
    nonBlankString(SIGN_UP_REQUIRED_MESSAGE),
    v.check((username) => Math.max(username.length, comparableUsername(username).length) <= MAX_NAME_LENGTH, `ユーザー名は${MAX_NAME_LENGTH}文字以内にしてください。`),
    v.check((username) => !/[<>]/.test(username) && !INVISIBLE_CHARACTER.test(username.replace(EMOJI_SEQUENCES, "")), "ユーザー名に「<」「>」や見えない文字は使えません。"),
    v.check((username) => !RESERVED_USERNAMES.includes(comparableUsername(username)), "このユーザー名は使えません。別の名前にしてください。")
  ),
  email: emailAddress(SIGN_UP_REQUIRED_MESSAGE),
  password: newPassword(SIGN_UP_REQUIRED_MESSAGE),
});

const verificationCode = v.pipe(
  v.string(),
  v.check((code) => /^\d{6}$/.test(code.normalize("NFKC").trim()), "メールに書かれた6桁の確認コードを入力してください。")
);

export const verificationCodeSchema = v.object({ code: verificationCode });

export const passwordResetRequestSchema = v.object({ email: emailAddress("メールアドレスを入力してください。") });

export const passwordResetSchema = v.object({ code: verificationCode, password: newPassword("新しいパスワードを入力してください。") });

const TOO_LARGE_OR_DIVIDED_BY_ZERO = /(?:^|[^.\d])\d{9}|\/0+(?![\d.])/;

export const recipeSchema = v.object({
  title: nonBlankString("レシピのタイトルを入力してください。"),
  ingredients: v.pipe(
    v.array(v.object({ name: v.string(), amount: v.string() })),
    v.check((ingredients) => ingredients.every(({ name, amount }) => name.trim() || !amount.trim()), "名前の無い材料があります。名前を入れるか、その行を消してください。"),
    v.check((ingredients) => !ingredients.some(({ amount }) => TOO_LARGE_OR_DIVIDED_BY_ZERO.test(amount.normalize("NFKC"))), "材料の分量に使えない数があります。"),
    v.check((ingredients) => ingredients.filter(({ name }) => name.trim()).length <= MAX_RECIPE_LINES, `材料は${MAX_RECIPE_LINES}行までにしてください。`)
  ),
  steps: v.pipe(
    v.array(v.object({ body: v.string(), image_url: v.nullable(v.string()) })),
    v.check((steps) => steps.every(({ body, image_url: imageUrl }) => body.trim() || !imageUrl), "写真だけの手順があります。文章を入れるか、写真を外してください。"),
    v.check((steps) => steps.filter(({ body }) => body.trim()).length <= MAX_RECIPE_LINES, `手順は${MAX_RECIPE_LINES}行までにしてください。`)
  ),
  commit_message: nonBlankString("変更メモを入力してください。"),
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

export const cookingReportSchema = v.pipe(
  v.object({ body: v.string(), image_url: v.nullable(v.string()) }),
  v.forward(
    v.check(({ body, image_url: imageUrl }) => body.trim() !== "" || imageUrl !== null, "写真かひとことを入れてください。"),
    ["image_url"]
  )
);

export const MAX_BIO_LENGTH = 300;

// Blank is allowed: saving an empty bio clears it.
export const bioSchema = v.object({
  bio: v.pipe(v.string(), v.maxLength(MAX_BIO_LENGTH, `自己紹介は${MAX_BIO_LENGTH}文字以内にしてください。`)),
});
