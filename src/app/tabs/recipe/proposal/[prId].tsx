import { toast } from "sonner-native";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles, spacing, iconSize } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import { errorReason, httpStatusOfError } from "../../../../lib/api";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { formatCommitDate } from "../../../../lib/api-recipe";
import { closePullRequest, fetchPullRequestDetail, mergePullRequest, PULL_REQUEST_STATUS_LABEL } from "../../../../lib/api-pull-request";
import { confirmAction } from "../../../../lib/confirm";
import { RecipeChangesView } from "../../../../components/recipe/RecipeChangesView";
import { ProposerSummary } from "../../../../components/proposal/ProposerSummary";
import { Badge } from "../../../../components/ui/Badge";
import { Button } from "../../../../components/ui/Button";
import { ListRow } from "../../../../components/ui/ListRow";
import { NutritionChange } from "../../../../components/recipe/NutritionChange";
import { ProposalThread } from "../../../../components/proposal/ProposalThread";
import { LoadingScreen } from "../../../../components/ui/LoadingScreen";

export default function ProposalDetail() {
  const { prId } = useLocalSearchParams<{ prId: string }>();
  const pullRequestId = Number(prId);
  const router = useRouter();
  const { accessToken } = useAuth();

  const fetchPullRequest = useCallback(
    () => fetchPullRequestDetail(pullRequestId, accessToken).then((apiResponse) => apiResponse.data),
    [pullRequestId, accessToken]
  );
  const { data: pullRequest, reload } = useFocusedRequest(fetchPullRequest, "提案を読み込めませんでした。");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function confirmAndMergeProposal() {
    if (!accessToken || !pullRequest) return;
    const isConfirmed = await confirmAction(
      "この提案を取り込みますか？",
      "上の変更があなたのレシピに反映されます。あとから変更履歴で元に戻せます。",
      "取り込む",
      false
    );
    if (!isConfirmed) return;
    setIsSubmitting(true);
    try {
      await mergePullRequest(pullRequest.id, pullRequest.source_head, accessToken);
      toast.success("取り込みました。");
      reload();
    } catch (mergeError) {
      toast.error("取り込めませんでした。", { description: errorReason(mergeError) });
      // 409 means the proposal or the recipe moved on; show what it is now.
      if (httpStatusOfError(mergeError) === 409) reload();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function confirmAndCloseProposal() {
    if (!accessToken || !pullRequest) return;
    if (!(await confirmAction("この提案を見送りますか？", "レシピは変更されません。", "見送る"))) return;
    setIsSubmitting(true);
    try {
      await closePullRequest(pullRequest.id, accessToken);
      toast.success("見送りました。");
      reload();
    } catch (closeError) {
      toast.error("見送れませんでした。", { description: errorReason(closeError) });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!pullRequest) {
    return (
      <LoadingScreen />
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "改良提案" }} />
      <KeyboardAwareScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bottomOffset={spacing.xxxl}>
        <Badge label={PULL_REQUEST_STATUS_LABEL[pullRequest.status]} />
        <Text style={styles.title}>{pullRequest.title}</Text>
        <Text style={styles.meta}>{formatCommitDate(pullRequest.created_at)}</Text>
        {pullRequest.content ? <Text style={styles.body}>{pullRequest.content}</Text> : null}

        <ProposerSummary proposer={pullRequest.proposer} />

        <View style={styles.linkRow}>
          <ListRow onPress={() => router.push(`/tabs/recipe/${pullRequest.source_recipe_id}`)}>
            <Text style={textStyles.meta}>提案のもとになったアレンジ</Text>
            <Text style={textStyles.itemTitle} numberOfLines={2}>
              {pullRequest.source_title ?? "非公開のアレンジ"}
            </Text>
          </ListRow>
          <MaterialIcons name="arrow-downward" size={iconSize.sm} color={colors.outline} style={styles.linkArrow} />
          <ListRow onPress={() => router.push(`/tabs/recipe/${pullRequest.target_recipe_id}`)}>
            <Text style={textStyles.meta}>取り込み先のレシピ</Text>
            <Text style={textStyles.itemTitle} numberOfLines={2}>
              {pullRequest.target_title ?? "非公開のレシピ"}
            </Text>
          </ListRow>
        </View>

        {pullRequest.nutrition ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>取り込むと塩分・糖質はこう変わります</Text>
            <NutritionChange {...pullRequest.nutrition} />
          </View>
        ) : null}

        {pullRequest.changes ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>取り込むと変わるところ</Text>
            <RecipeChangesView changes={pullRequest.changes} />
          </View>
        ) : null}


        {pullRequest.permissions.merge || pullRequest.permissions.close ? (
          <View style={styles.buttonRow}>
            {pullRequest.permissions.close ? (
              <Button label="見送る" variant="subtle" size="lg" onPress={confirmAndCloseProposal} disabled={isSubmitting} style={styles.closeButton} />
            ) : null}
            {pullRequest.permissions.merge ? (
              <Button label="取り込む" size="lg" onPress={confirmAndMergeProposal} isLoading={isSubmitting} style={styles.mergeButton} />
            ) : null}
          </View>
        ) : null}

        <View style={styles.section}>
          <ProposalThread
            pullRequestId={pullRequest.id}
            entries={pullRequest.thread}
            accessToken={accessToken}
            canComment={pullRequest.permissions.comment}
            onCommentPosted={reload}
          />
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  title: textStyles.itemTitle,
  meta: textStyles.meta,
  body: textStyles.body,
  linkRow: {
    gap: spacing.xs,
  },
  linkArrow: {
    alignSelf: "center",
  },
  section: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  sectionTitle: textStyles.subheading,
  buttonRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  closeButton: {
    flex: 1,
  },
  mergeButton: {
    flex: 1.5,
  },
});
