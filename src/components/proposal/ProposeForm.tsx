import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { TextField } from "../ui/TextField";
import { colors } from "../../theme";
import { apiErrorMessage, type ErrorMessagesByHttpStatus } from "../../lib/api";
import type { RecipeId } from "../../lib/api-recipe";
import { createPullRequest } from "../../lib/api-pull-request";
import { Button } from "../ui/Button";
import { Section } from "../ui/Section";

const SEND_ERRORS: ErrorMessagesByHttpStatus = {
  400: "元のレシピから変えたところがないため送れません。",
  403: "元のレシピが非公開になっているため送れません。",
  default: "送信に失敗しました。",
};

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
      setResult(apiErrorMessage(error, SEND_ERRORS));
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Section title="元のレシピに改良を提案する">
      <Text style={styles.hint}>
        このアレンジで変えたところを{parent.owner.username}さんに提案します。取り込まれると元のレシピに反映されます。
      </Text>
      <TextField value={title} onChangeText={setTitle} placeholder="何を変えましたか？" />
      <TextField
        value={content}
        onChangeText={setContent}
        placeholder="なぜ変えましたか？（任意）"
        multiline
      />
      <Button label="提案を送る" onPress={handleSend} isLoading={isSending} style={styles.button} />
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
  button: {
    alignSelf: "flex-start",
  },
});
