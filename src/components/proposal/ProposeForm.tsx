import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { TextField } from "../ui/TextField";
import { colors } from "../../theme";
import { apiErrorMessage, type ErrorMessagesByHttpStatus } from "../../lib/api";
import type { RecipeId } from "../../lib/api-recipe";
import { createPullRequest } from "../../lib/api-pull-request";
import { Button } from "../ui/Button";
import { Section } from "../ui/Section";

const SEND_PROPOSAL_ERRORS: ErrorMessagesByHttpStatus = {
  400: "元のレシピから変えたところがないため送れません。",
  403: "元のレシピが非公開になっているため送れません。",
  default: "送信に失敗しました。",
};

type Props = {
  recipeId: RecipeId;
  parentRecipe: { owner: { username: string } };
  token: string;
};

// Sends this arrangement's changes to the original's author.
export function ProposeForm({ recipeId, parentRecipe, token }: Props) {
  const [proposalTitle, setProposalTitle] = useState("");
  const [proposalReason, setProposalReason] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [resultMessage, setResultMessage] = useState("");

  async function handleSend() {
    if (!proposalTitle.trim()) return;
    setIsSending(true);
    setResultMessage("");
    try {
      await createPullRequest(recipeId, { title: proposalTitle, content: proposalReason || undefined }, token);
      setResultMessage("送りました。返事はプロフィールの「送った提案」で確認できます。");
      setProposalTitle("");
      setProposalReason("");
    } catch (error) {
      setResultMessage(apiErrorMessage(error, SEND_PROPOSAL_ERRORS));
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Section title="元のレシピに改良を提案する">
      <Text style={styles.hint}>
        このアレンジで変えたところを{parentRecipe.owner.username}さんに提案します。取り込まれると元のレシピに反映されます。
      </Text>
      <TextField value={proposalTitle} onChangeText={setProposalTitle} placeholder="何を変えましたか？" />
      <TextField
        value={proposalReason}
        onChangeText={setProposalReason}
        placeholder="なぜ変えましたか？（任意）"
        multiline
      />
      <Button label="提案を送る" onPress={handleSend} isLoading={isSending} style={styles.button} />
      {resultMessage ? <Text style={styles.hint}>{resultMessage}</Text> : null}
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
