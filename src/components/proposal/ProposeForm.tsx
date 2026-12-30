import { StyleSheet, Text } from "react-native";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner-native";
import { TextField } from "../ui/TextField";
import { textStyles } from "../../theme";
import { errorReason } from "../../lib/api";
import type { RecipeId } from "../../lib/api-recipe";
import { createPullRequest } from "../../lib/api-pull-request";
import { MAX_NAME_LENGTH, MAX_TEXT_LENGTH, proposalSchema } from "../../lib/form-schemas";
import { useValidatedForm } from "../../hooks/useValidatedForm";
import { Button } from "../ui/Button";
import { Section } from "../ui/Section";

type Props = {
  recipeId: RecipeId;
  parentRecipe: { owner: { username: string } };
  accessToken: string;
};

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
      <FormProvider {...proposalForm}>
        <TextField name="title" placeholder="何を変えましたか？" maxLength={MAX_NAME_LENGTH} />
        <TextField name="reason" placeholder="なぜ変えましたか？（任意）" multiline maxLength={MAX_TEXT_LENGTH} />
      </FormProvider>
      <Button label="提案を送る" onPress={sendProposal} isLoading={proposalForm.isSubmitting} style={styles.button} />
    </Section>
  );
}

const styles = StyleSheet.create({
  hint: textStyles.hint,
  button: {
    alignSelf: "flex-start",
  },
});
