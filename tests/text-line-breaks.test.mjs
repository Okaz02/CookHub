import test from "node:test";
import assert from "node:assert/strict";
import { loadFromApp, mount, mountedProps, React } from "./support/app-harness.mjs";

const { Text } = loadFromApp("components/ui/Text.tsx");

async function shownWithBreaks(text, props) {
  const page = await mount(React.createElement(Text, props, text));
  const [{ children }] = mountedProps("Text");
  await page.unmount();
  return [children].flat().map((part) => (part?.type === "wbr" ? "|" : part)).join("");
}

test("文は文節の間で改行し、言葉の中では改行しない", async () => {
  assert.equal(await shownWithBreaks("明るい食卓"), "明るい|食卓");
  assert.equal(await shownWithBreaks("だいこんと豚バラ肉の煮物"), "だいこんと|豚バラ肉の|煮物");
});

test("1行に入らない長い名前は、「／」のあとか、漢字・ひらがな・カタカナが変わる所で改行する", async () => {
  assert.equal(await shownWithBreaks("塩分ひかえめ肉じゃが"), "塩分ひかえめ|肉じゃが");
  assert.equal(await shownWithBreaks("へっちょこだんご／うきうきだんご"), "へっちょこだんご／|うきうきだんご");
});

test("「・」の前後では改行しない", async () => {
  assert.equal(await shownWithBreaks("kenさんが、一緒に作る人に追加しました ・ 12分前"), "kenさんが、|一緒に|作る|人に|追加しました\u00a0・\u00a012分前");
  assert.equal(await shownWithBreaks("「雑煮」へ ・ 返事待ち ・ 3日前"), "「雑煮」\u2060へ\u00a0・\u00a0返事待ち\u00a0・\u00a03日前");
});

test("かっこのあとの「へ」や「を」は、行の頭に出さない", async () => {
  assert.equal(await shownWithBreaks("「京風の白味噌雑煮」へ ・ 返事待ち"), "「京風の|白味噌雑煮」\u2060へ\u00a0・\u00a0返事待ち");
  assert.equal(await shownWithBreaks("「雑煮」を削除しますか？"), "「雑煮」\u2060を|削除しますか？");
});

test("1行だけ出す文字には、改行の目印を入れない", async () => {
  assert.equal(await shownWithBreaks("だいこんと豚バラ肉の煮物", { numberOfLines: 1 }), "だいこんと豚バラ肉の煮物");
});
