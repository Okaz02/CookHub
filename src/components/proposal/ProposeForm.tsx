import { useCallback } from "react";
import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner-native";
import { TextField } from "../ui/TextField";
import { colors, textStyles } from "../../theme";
import { ApiError, errorReason } from "../../lib/api";
import { formatRelativeTime, type RecipeId } from "../../lib/api-recipe";
import { createPullRequest, fetchSentPullRequests, PULL_REQUEST_STATUS_LABEL } from "../../lib/api-pull-request";
import { MAX_NAME_LENGTH, MAX_TEXT_LENGTH, proposalSchema } from "../../lib/form-schemas";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { useValidatedForm } from "../../hooks/useValidatedForm";
import { Button } from "../ui/Button";
import { ListRow } from "../ui/ListRow";
import { Section } from "../ui/Section";

type Props = {
  recipeId: RecipeId;
  parentRecipe: { owner: { username: string } };
  accessToken: string;
};

export function ProposeForm({ recipeId, parentRecipe, accessToken }: Props) {
  const router = useRouter();
  const fetchSentProposals = useCallback(() => fetchSentPullRequests(accessToken), [accessToken]);
  const { data: sentProposals, isLoading, reload, setData: setSentProposals } = useFocusedRequest(fetchSentProposals, "返事待ちの提案があるか確かめられませんでした。");
  const pendingProposal = sentProposals?.find(({ source_recipe_id, status }) => source_recipe_id === recipeId && status === "open");
  const proposalForm = useValidatedForm(proposalSchema, { title: "", reason: "" });

  const sendProposal = proposalForm.submitWith(async ({ title, reason }) => {
    try {
      const sentProposal = await createPullRequest(recipeId, { title, content: reason || undefined }, accessToken);
      toast.success("送りました。返事はプロフィールの「送った提案」で確認できます。");
      proposalForm.reset();
      setSentProposals((previousProposals) => [sentProposal, ...(previousProposals ?? [])]);
    } catch (error) {
      toast.error("提案を送れませんでした。", { description: errorReason(error) });
      if (error instanceof ApiError && error.status === 409) reload();
    }
  });

  if (isLoading) {
    return (
      <Section title="元のレシピに改良を提案する">
        <ActivityIndicator color={colors.roastedBean} />
      </Section>
    );
  }

  if (pendingProposal) {
    return (
      <Section title="元のレシピに改良を提案する">
        <Text style={styles.hint}>このアレンジからの提案は、返事待ちです。返事が来るか、自分で見送ると、新しく出せます。</Text>
        <ListRow onPress={() => router.push(`/tabs/recipe/proposal/${pendingProposal.id}`)}>
          <Text style={textStyles.itemTitle} numberOfLines={2}>
            {pendingProposal.title}
          </Text>
          <Text style={textStyles.meta}>
            {formatRelativeTime(pendingProposal.created_at)} ・ {PULL_REQUEST_STATUS_LABEL[pendingProposal.status]}
          </Text>
        </ListRow>
      </Section>
    );
  }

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
