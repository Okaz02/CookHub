import { StyleSheet, Text } from "react-native";
import { toast } from "sonner-native";
import { FormScope } from "../form/FormScope";
import { FormTextField } from "../form/FormTextField";
import { colors } from "../../theme";
import { errorReason } from "../../lib/api";
import type { RecipeId } from "../../lib/api-recipe";
import { createPullRequest } from "../../lib/api-pull-request";
import { proposalSchema } from "../../lib/form-schemas";
import { useValidatedForm } from "../../hooks/useValidatedForm";
import { Button } from "../ui/Button";
import { Section } from "../ui/Section";

type Props = {
  recipeId: RecipeId;
  parentRecipe: { owner: { username: string } };
  accessToken: string;
};

// Sends this arrangement's changes to the original's author.
export function ProposeForm({ recipeId, parentRecipe, accessToken }: Props) {
  const proposalForm = useValidatedForm(proposalSchema, { title: "", reason: "" });

  const sendProposal = proposalForm.submitWith(async ({ title, reason }) => {
    try {
      await createPullRequest(recipeId, { title, content: reason || undefined }, accessToken);
      toast.success("送りました。返事はプロフィールの「送った提案」で確認できます。");
      proposalForm.reset();
    } catch (error) {
      toast.error("提案を送れませんでした。", { description: errorReason(error) });
    }
  });

  return (
    <Section title="元のレシピに改良を提案する">
      <Text style={styles.hint}>
        このアレンジで変えたところを{parentRecipe.owner.username}さんに提案します。取り込まれると元のレシピに反映されます。
      </Text>
      <FormScope form={proposalForm}>
        <FormTextField name="title" placeholder="何を変えましたか？" />
        <FormTextField name="reason" placeholder="なぜ変えましたか？（任意）" multiline />
      </FormScope>
      <Button label="提案を送る" onPress={sendProposal} isLoading={proposalForm.isSubmitting} style={styles.button} />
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
