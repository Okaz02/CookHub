import { toast } from "sonner-native";
import { useCallback, useState } from "react";
import { FormProvider } from "react-hook-form";
import { StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles, spacing, iconSize } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import { ApiError, errorReason } from "../../../../lib/api";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { useValidatedForm } from "../../../../hooks/useValidatedForm";
import { formatCommitDate, formatGrams, formatGramsDelta, formatRelativeTime } from "../../../../lib/api-recipe";
import { closePullRequest, fetchPullRequestDetail, mergePullRequest, postPullRequestComment, PULL_REQUEST_STATUS_LABEL } from "../../../../lib/api-pull-request";
import { MAX_COMMENT_LENGTH, proposalCommentSchema } from "../../../../lib/form-schemas";
import { confirmAction } from "../../../../lib/confirm";
import { RecipeChangesView } from "../../../../components/recipe/RecipeChangesView";
import { acceptanceText } from "../../../../components/proposal/ProposerByline";
import { Avatar } from "../../../../components/ui/Avatar";
import { Badge } from "../../../../components/ui/Badge";
import { Button } from "../../../../components/ui/Button";
import { Byline } from "../../../../components/ui/Byline";
import { ListRow } from "../../../../components/ui/ListRow";
import { StatTile } from "../../../../components/ui/StatTile";
import { Card } from "../../../../components/ui/Card";
import { NutritionCaveats } from "../../../../components/recipe/NutritionCaveats";
import { Section } from "../../../../components/ui/Section";
import { TextField } from "../../../../components/ui/TextField";
import { LoadingScreen } from "../../../../components/ui/LoadingScreen";
import { EmptyState } from "../../../../components/ui/EmptyState";

const NUTRIENTS = [
  { key: "salt", label: "塩分" },
  { key: "sugar", label: "糖質" },
] as const;

// The router keeps this screen mounted when only the prId changes; the key keeps an unsent comment
// from moving on to the next proposal.
export default function ProposalScreen() {
  const { prId } = useLocalSearchParams<{ prId: string }>();
  return <ProposalDetail key={prId} prId={prId} />;
}

function ProposalDetail({ prId }: { prId: string }) {
  const pullRequestId = Number(prId);
  const router = useRouter();
  const accessToken = useAuth().accessToken!;

  const fetchPullRequest = useCallback(() => fetchPullRequestDetail(pullRequestId, accessToken), [pullRequestId, accessToken]);
  const { data: pullRequest, isLoading, reload } = useFocusedRequest(fetchPullRequest, "提案を読み込めませんでした。");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const commentForm = useValidatedForm(proposalCommentSchema, { body: "" });

  const sendComment = commentForm.submitWith(async ({ body }) => {
    try {
      await postPullRequestComment(pullRequestId, body.trim(), accessToken);
      commentForm.reset();
      reload();
    } catch (error) {
      toast.error("コメントを送れませんでした。", { description: errorReason(error) });
    }
  });

  async function confirmAndMergeProposal() {
    if (!pullRequest) return;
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
      if (mergeError instanceof ApiError && mergeError.status === 409) reload();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function confirmAndCloseProposal() {
    if (!pullRequest) return;
    if (!(await confirmAction("この提案を見送りますか？", "レシピは変更されません。", "見送る"))) return;
    setIsSubmitting(true);
    try {
      await closePullRequest(pullRequest.id, accessToken);
      toast.success("見送りました。");
      reload();
    } catch (closeError) {
      toast.error("見送れませんでした。", { description: errorReason(closeError) });
      if (closeError instanceof ApiError && closeError.status === 409) reload();
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) return <LoadingScreen />;
  if (!pullRequest) return <EmptyState icon="error-outline">提案を読み込めませんでした</EmptyState>;

  const { changes, nutrition, permissions, proposer } = pullRequest;

  const threadEntries = pullRequest.thread.map((entry) => {
    if (entry.kind === "comment") {
      return (
        <Card key={`c${entry.comment.id}`} style={styles.comment}>
          <Byline user={entry.comment.author}>{formatRelativeTime(entry.occurred_at)}</Byline>
          <Text style={styles.body}>{entry.comment.body}</Text>
        </Card>
      );
    }
    return (
      <View key={`u${entry.commit.sha}`} style={styles.update}>
        <MaterialIcons name="edit-note" size={iconSize.sm} color={colors.mutedForest} />
        <Text style={styles.updateText}>
          {entry.commit.author.username ?? "提案者"}さんがアレンジを更新: {entry.commit.message}
        </Text>
        <Text style={styles.meta}>{formatRelativeTime(entry.occurred_at)}</Text>
      </View>
    );
  });

  return (
    <KeyboardAwareScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bottomOffset={spacing.xxxl}>
      <Stack.Screen options={{ title: "改良提案" }} />
      <Badge label={PULL_REQUEST_STATUS_LABEL[pullRequest.status]} />
      <Text style={styles.title}>{pullRequest.title}</Text>
      <Text style={styles.meta}>{formatCommitDate(pullRequest.created_at)}</Text>
      {pullRequest.content ? <Text style={styles.body}>{pullRequest.content}</Text> : null}

      <Card onPress={() => router.push({ pathname: "/tabs/user/[username]", params: { username: proposer.username } })}>
        <View style={styles.proposer}>
          <View style={styles.proposerHeader}>
            <Avatar user={proposer} />
            <View style={styles.proposerHeaderText}>
              <Text style={textStyles.bodyStrong}>{proposer.username}さんからの提案</Text>
              {proposer.stats !== undefined && <Text style={styles.acceptance}>{acceptanceText(proposer.stats)}</Text>}
            </View>
          </View>
          {proposer.stats !== undefined && (
            <View style={styles.proposerStats}>
              <StatTile label="公開レシピ" count={proposer.stats.recipes_count + proposer.stats.arrangements_count} />
              <StatTile label="もらったいいね" count={proposer.stats.stars_received} />
              <StatTile label="フォロワー" count={proposer.stats.followers_count} />
              <StatTile label="見送られた提案" count={proposer.stats.proposals_closed} />
            </View>
          )}
        </View>
      </Card>

      <View style={styles.linkRow}>
        <ListRow onPress={pullRequest.source_recipe_id === null ? undefined : () => router.push(`/tabs/recipe/${pullRequest.source_recipe_id}`)}>
          <Text style={textStyles.meta}>提案のもとになったアレンジ</Text>
          <Text style={textStyles.itemTitle} numberOfLines={2}>
            {pullRequest.source_title ?? "非公開のアレンジ"}
          </Text>
        </ListRow>
        <MaterialIcons name="arrow-downward" size={iconSize.sm} color={colors.outline} style={styles.linkArrow} />
        <ListRow onPress={pullRequest.target_title === null ? undefined : () => router.push(`/tabs/recipe/${pullRequest.target_recipe_id}`)}>
          <Text style={textStyles.meta}>取り込み先のレシピ</Text>
          <Text style={textStyles.itemTitle} numberOfLines={2}>
            {pullRequest.target_title ?? "非公開のレシピ"}
          </Text>
        </ListRow>
      </View>

      {nutrition !== null && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>取り込むと塩分・糖質はこう変わります</Text>
          <Card style={styles.nutritionLines}>
            <Text style={styles.meta}>{nutrition.after.per_serving ? "1人分あたり" : "レシピ全体"}</Text>
            {NUTRIENTS.map(({ key: nutrient, label }) => {
              const gramsDelta = nutrition.delta[nutrient];
              return (
                <View key={nutrient} style={styles.nutrientRow}>
                  <Text style={styles.meta}>{label}</Text>
                  <Text style={styles.nutrientBefore}>{formatGrams(nutrition.before[nutrient])}</Text>
                  <Text style={styles.nutrientArrow}>→</Text>
                  <Text style={textStyles.itemTitle}>{formatGrams(nutrition.after[nutrient])}</Text>
                  <Text style={[styles.nutrientDelta, gramsDelta < 0 && styles.nutrientDecrease, gramsDelta > 0 && styles.nutrientIncrease]}>
                    （{formatGramsDelta(gramsDelta)}）
                  </Text>
                </View>
              );
            })}
            {nutrition.before.per_serving !== nutrition.after.per_serving && (
              <Text style={textStyles.hint}>人数の記載が変わるため、単純には比べられません。</Text>
            )}
            <NutritionCaveats nutrition={nutrition.after} />
          </Card>
        </View>
      )}

      {changes !== null && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>取り込むと変わるところ</Text>
          <RecipeChangesView changes={changes} />
        </View>
      )}

      {(permissions.merge || permissions.close) && (
        <View style={styles.buttonRow}>
          {permissions.close && (
            <Button label="見送る" variant="subtle" size="lg" onPress={confirmAndCloseProposal} disabled={isSubmitting} style={styles.closeButton} />
          )}
          {permissions.merge && (
            <Button label="取り込む" size="lg" onPress={confirmAndMergeProposal} isLoading={isSubmitting} style={styles.mergeButton} />
          )}
        </View>
      )}

      <View style={styles.section}>
        <Section title="やり取り">
          {threadEntries}
          {permissions.comment ? (
            <FormProvider {...commentForm}>
              <TextField name="body" placeholder="例）砂糖はそのままにしてくれたら取り込みます" multiline maxLength={MAX_COMMENT_LENGTH} />
              <Button label="コメントする" onPress={sendComment} isLoading={commentForm.isSubmitting} style={styles.commentButton} />
            </FormProvider>
          ) : (
            <Text style={styles.meta}>コメントするにはログインしてください。</Text>
          )}
        </Section>
      </View>
    </KeyboardAwareScrollView>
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
  proposer: {
    gap: spacing.md,
  },
  proposerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  proposerHeaderText: {
    flex: 1,
    gap: spacing.xxs,
  },
  acceptance: {
    ...textStyles.meta,
    color: colors.mutedForest,
  },
  proposerStats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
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
  nutritionLines: {
    gap: spacing.xs,
  },
  nutrientRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  nutrientBefore: {
    ...textStyles.body,
    color: colors.outline,
  },
  nutrientArrow: {
    ...textStyles.body,
    color: colors.onSurfaceVariant,
  },
  nutrientDelta: {
    ...textStyles.bodyStrong,
    color: colors.onSurfaceVariant,
  },
  nutrientDecrease: {
    color: colors.mutedForest,
  },
  nutrientIncrease: {
    color: colors.error,
  },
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
  comment: {
    gap: spacing.xs,
  },
  update: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  updateText: {
    ...textStyles.meta,
    flexShrink: 1,
    color: colors.mutedForest,
  },
  commentButton: {
    alignSelf: "flex-start",
  },
});
