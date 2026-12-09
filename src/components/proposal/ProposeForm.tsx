import { StyleSheet, Text } from "react-native";
import { useForm } from "react-hook-form";
import { toast } from "sonner-native";
import { FormTextField } from "../form/FormTextField";
import { colors } from "../../theme";
import { apiErrorMessage, type ErrorMessagesByHttpStatus } from "../../lib/api";
import type { RecipeId } from "../../lib/api-recipe";
import { createPullRequest } from "../../lib/api-pull-request";
import { proposalSchema } from "../../lib/form-schemas";
import { checkFormWith, notifyFirstFormError } from "../../lib/form-validation";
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
  const { control, handleSubmit, reset, formState } = useForm({
    resolver: checkFormWith(proposalSchema),
    defaultValues: { title: "", reason: "" },
  });

  const sendProposal = handleSubmit(async ({ title, reason }) => {
    try {
      await createPullRequest(recipeId, { title, content: reason || undefined }, token);
      toast.success("送りました。返事はプロフィールの「送った提案」で確認できます。");
      reset();
    } catch (error) {
      toast.error(apiErrorMessage(error, SEND_PROPOSAL_ERRORS));
    }
  }, notifyFirstFormError);

  return (
    <Section title="元のレシピに改良を提案する">
      <Text style={styles.hint}>
        このアレンジで変えたところを{parentRecipe.owner.username}さんに提案します。取り込まれると元のレシピに反映されます。
      </Text>
      <FormTextField control={control} name="title" placeholder="何を変えましたか？" />
      <FormTextField control={control} name="reason" placeholder="なぜ変えましたか？（任意）" multiline />
      <Button label="提案を送る" onPress={sendProposal} isLoading={formState.isSubmitting} style={styles.button} />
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
