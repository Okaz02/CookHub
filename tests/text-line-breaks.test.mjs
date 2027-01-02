import test from "node:test";
import assert from "node:assert/strict";
import { loadFromApp, mount, mountedProps, React, textIn } from "./support/app-harness.mjs";

const { Text } = loadFromApp("components/ui/Text.tsx");

async function shownWithBreaks(text, props) {
  const page = await mount(React.createElement(Text, props, text));
  const [{ children }] = mountedProps("Text");
  await page.unmount();
  return [children].flat().map((part) => (part?.type === "wbr" ? "|" : textIn(part))).join("");
}

test("文は文節の間で改行し、言葉の中では改行しない", async () => {
  assert.equal(await shownWithBreaks("明るい食卓"), "明るい|食卓");
  assert.equal(await shownWithBreaks("だいこんと豚バラ肉の煮物"), "だいこんと|豚バラ肉の|煮物");
});

test("1行に入らない長い名前は、「／」のあとか、漢字・ひらがな・カタカナが変わる所で改行する", async () => {
  assert.equal(await shownWithBreaks("塩分ひかえめ肉じゃが"), "塩分ひかえめ|肉じゃが");
  assert.equal(await shownWithBreaks("へっちょこだんご／うきうきだんご"), "へっちょこだんご／|うきうきだんご");
});

test("1行だけ出す文字には、改行の目印を入れない", async () => {
  assert.equal(await shownWithBreaks("だいこんと豚バラ肉の煮物", { numberOfLines: 1 }), "だいこんと豚バラ肉の煮物");
});
