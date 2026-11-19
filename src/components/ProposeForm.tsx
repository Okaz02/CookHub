import { useState } from "react";
import { StyleSheet, Text, TextInput } from "react-native";
import { colors } from "../theme";
import { errorStatus } from "../lib/api";
import type { RecipeId } from "../lib/api-recipe";
import { createPullRequest } from "../lib/api-pull-request";
import { Button } from "./Button";
import { Section } from "./Section";

function errorMessage(error: unknown) {
  switch (errorStatus(error)) {
    case 400:
      return "元のレシピから変えたところがないため送れません。";
    case 403:
      return "元のレシピが非公開になっているため送れません。";
    default:
      return "送信に失敗しました。";
  }
}

type Props = {
  recipeId: RecipeId;
  parent: { owner: { username: string } };
  token: string;
};

// Sends this arrangement's changes to the original's author.
export function ProposeForm({ recipeId, parent, token }: Props) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState("");

  async function handleSend() {
    if (!title.trim()) return;
    setIsSending(true);
    setResult("");
    try {
      await createPullRequest(recipeId, { title, content: content || undefined }, token);
      setResult("送りました。返事はプロフィールの「送った提案」で確認できます。");
      setTitle("");
      setContent("");
    } catch (error) {
      setResult(errorMessage(error));
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Section title="元のレシピに改良を提案する">
      <Text style={styles.hint}>
        このアレンジで変えたところを{parent.owner.username}さんに提案します。取り込まれると元のレシピに反映されます。
      </Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="何を変えましたか？" />
      <TextInput
        style={[styles.input, styles.multiline]}
        value={content}
        onChangeText={setContent}
        placeholder="なぜ変えましたか？（任意）"
        multiline
      />
      <Button label="提案を送る" onPress={handleSend} loading={isSending} style={styles.button} />
      {result ? <Text style={styles.hint}>{result}</Text> : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
  },
  input: {
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    color: colors.onSurface,
  },
  multiline: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  button: {
    alignSelf: "flex-start",
  },
});
