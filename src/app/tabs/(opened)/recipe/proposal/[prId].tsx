import { toast } from "sonner-native";
import { useCallback, useState } from "react";
import { FormProvider } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, spacing, iconSize } from "@/theme";
import { Text } from "@/components/ui/Text";
import { useAuth } from "@/context/AuthContext";
import { useNewNotificationCount } from "@/context/NewNotificationCountContext";
import { ApiError, errorReason } from "@/lib/api";
import { useFocusedRequest } from "@/hooks/useFocusedRequest";
import { useValidatedForm } from "@/hooks/useValidatedForm";
import { formatGrams, formatGramsDelta, formatRelativeTime } from "@/lib/api-recipe";
import type { Nutrition, PullRequestDetail } from "@/lib/api-schema";
import { closePullRequest, fetchPullRequestDetail, mergePullRequest, postPullRequestComment, PULL_REQUEST_STATUS_LABEL } from "@/lib/api-pull-request";
import { MAX_COMMENT_LENGTH, proposalCommentSchema } from "@/lib/form-schemas";
import { confirmAction } from "@/lib/confirm";
import { RecipeChangesView } from "@/components/recipe/RecipeChangesView";
import { acceptanceText } from "@/components/proposal/ProposerByline";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Byline } from "@/components/ui/Byline";
import { IconLabel } from "@/components/ui/IconLabel";
import { ListRow } from "@/components/ui/ListRow";
import { StatTile } from "@/components/ui/StatTile";
import { Card } from "@/components/ui/Card";
import { NutritionCaveats } from "@/components/recipe/NutritionCaveats";
import { Section } from "@/components/ui/Section";
import { TextField } from "@/components/ui/TextField";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { EmptyState } from "@/components/ui/EmptyState";
import { Screen } from "@/components/ui/Screen";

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

  const { refreshNewCount } = useNewNotificationCount();

  const fetchPullRequest = useCallback(
    () => fetchPullRequestDetail(pullRequestId, accessToken).finally(refreshNewCount),
    [pullRequestId, accessToken, refreshNewCount]
  );
  const { data: pullRequest, isLoading, reload } = useFocusedRequest(fetchPullRequest, "提案を読み込めませんでした。");
  if (isLoading) return <LoadingScreen />;
  if (!pullRequest) return <EmptyState icon="error-outline">提案を読み込めませんでした</EmptyState>;

  const { changes, nutrition, proposer } = pullRequest;
  const proposerRecord = acceptanceText(proposer.stats);

  return (
    <Screen preset="form">
      <Stack.Screen options={{ title: "改良提案" }} />
      <Badge label={PULL_REQUEST_STATUS_LABEL[pullRequest.status]} />
      <Text preset="itemTitle">{pullRequest.title}</Text>
      <Text preset="meta">{formatRelativeTime(pullRequest.created_at)}</Text>
      {pullRequest.content ? <Text preset="body">{pullRequest.content}</Text> : null}

      <Card onPress={() => router.push({ pathname: "/tabs/user/[username]", params: { username: proposer.username } })}>
        <View style={styles.proposer}>
          <View style={styles.proposerHeader}>
            <Avatar user={proposer} />
            <View style={styles.proposerHeaderText}>
              <Text preset="body">{proposer.username}さんからの提案</Text>
              {proposerRecord !== null && <Text preset="meta" style={styles.acceptance}>{proposerRecord}</Text>}
            </View>
          </View>
          <View style={styles.proposerStats}>
            <StatTile label="公開レシピ" count={proposer.stats.recipes_count + proposer.stats.arrangements_count} />
            <StatTile label="もらったいいね" icon="favorite-border" count={proposer.stats.stars_received} />
            <StatTile label="フォロワー" count={proposer.stats.followers_count} />
          </View>
        </View>
      </Card>

      <View style={styles.linkRow}>
        <ListRow onPress={pullRequest.source_recipe_id === null ? undefined : () => router.push(`/tabs/recipe/${pullRequest.source_recipe_id}`)}>
          <Text preset="meta">提案のもとになったアレンジ</Text>
          <Text preset="itemTitle" numberOfLines={2}>
            {pullRequest.source_title ?? "非公開のアレンジ"}
          </Text>
        </ListRow>
        <MaterialIcons name="arrow-downward" size={iconSize.sm} color={colors.outline} style={styles.linkArrow} />
        <ListRow onPress={pullRequest.target_title === null ? undefined : () => router.push(`/tabs/recipe/${pullRequest.target_recipe_id}`)}>
          <Text preset="meta">取り込み先のレシピ</Text>
          <Text preset="itemTitle" numberOfLines={2}>
            {pullRequest.target_title ?? "非公開のレシピ"}
          </Text>
        </ListRow>
      </View>

      {nutrition !== null && (
        <View style={styles.section}>
          <Section title="取り込むと塩分・糖質はこう変わります" info={<NutritionCaveats nutrition={nutrition.after} />}>
            <NutritionChange nutrition={nutrition} />
          </Section>
        </View>
      )}

      {changes !== null && (
        <View style={styles.section}>
          <Section title="取り込むと変わるところ">
            <RecipeChangesView changes={changes} />
          </Section>
        </View>
      )}

      <ProposalDecision pullRequest={pullRequest} onProposalChanged={reload} />

      <View style={styles.section}>
        <Section title="やり取り">
          <ProposalThread pullRequest={pullRequest} onCommentSent={reload} />
        </Section>
      </View>
    </Screen>
  );
}

function NutritionChange({ nutrition }: { nutrition: NonNullable<PullRequestDetail["nutrition"]> }) {
  const { before, after, delta } = nutrition;
  const basisOf = ({ per_serving: isPerServing }: Nutrition) => (isPerServing ? "1人分あたり" : "レシピ全体");
  const isComparable = before.per_serving === after.per_serving;
  return (
    <Card style={styles.nutritionLines}>
      <Text preset="meta">{isComparable ? basisOf(after) : `${basisOf(before)} → ${basisOf(after)}`}</Text>
      {NUTRIENTS.map(({ key: nutrient, label }) => {
        const gramsDelta = delta[nutrient];
        return (
          <View key={nutrient} style={styles.nutrientRow}>
            <Text preset="meta">{label}</Text>
            <Text preset="body" style={styles.nutrientBefore}>{formatGrams(before[nutrient])}</Text>
            <Text preset="body">→</Text>
            <Text preset="body">{formatGrams(after[nutrient])}</Text>
            {isComparable && (
              <Text preset="body" style={[gramsDelta < 0 && styles.nutrientDecrease, gramsDelta > 0 && styles.nutrientIncrease]}>
                {formatGramsDelta(gramsDelta)}
              </Text>
            )}
          </View>
        );
      })}
    </Card>
  );
}

function ProposalDecision({ pullRequest, onProposalChanged }: { pullRequest: PullRequestDetail; onProposalChanged: () => void }) {
  const accessToken = useAuth().accessToken!;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { source_head: sourceHead, permissions } = pullRequest;

  async function sendDecision(decide: () => Promise<unknown>, doneMessage: string, failureMessage: string) {
    setIsSubmitting(true);
    try {
      await decide();
      toast.success(doneMessage);
      onProposalChanged();
    } catch (error) {
      toast.error(failureMessage, { description: errorReason(error) });
      // 409 means the proposal or the recipe moved on; show what it is now.
      if (error instanceof ApiError && error.status === 409) onProposalChanged();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function confirmAndMergeProposal() {
    if (!sourceHead) return;
    const isConfirmed = await confirmAction(
      "この提案を取り込みますか？",
      "上の変更があなたのレシピに反映されます。あとから変更履歴で元に戻せます。",
      "取り込む",
      false
    );
    if (!isConfirmed) return;
    await sendDecision(() => mergePullRequest(pullRequest.id, sourceHead, accessToken), "取り込みました。", "取り込めませんでした。");
  }

  async function confirmAndCloseProposal() {
    if (!(await confirmAction("この提案を見送りますか？", "レシピは変更されません。", "見送る"))) return;
    await sendDecision(() => closePullRequest(pullRequest.id, accessToken), "見送りました。", "見送れませんでした。");
  }

  if (!permissions.close && !permissions.merge) return null;
  return (
    <View style={styles.buttonRow}>
      {permissions.close && (
        <Button label="見送る" variant="subtle" size="lg" onPress={confirmAndCloseProposal} disabled={isSubmitting} style={styles.closeButton} />
      )}
      {permissions.merge && <Button label="取り込む" size="lg" onPress={confirmAndMergeProposal} isLoading={isSubmitting} style={styles.mergeButton} />}
    </View>
  );
}

function ProposalThread({ pullRequest, onCommentSent }: { pullRequest: PullRequestDetail; onCommentSent: () => void }) {
  const accessToken = useAuth().accessToken!;
  const commentForm = useValidatedForm(proposalCommentSchema, { body: "" });

  const sendComment = commentForm.submitWith(async ({ body }) => {
    try {
      await postPullRequestComment(pullRequest.id, body.trim(), accessToken);
      commentForm.reset();
      onCommentSent();
    } catch (error) {
      toast.error("コメントを送れませんでした。", { description: errorReason(error) });
    }
  });

  return (
    <>
      {pullRequest.thread.map((entry) =>
        entry.kind === "comment" ? (
          <Card key={`c${entry.comment.id}`} style={styles.comment}>
            <Byline user={entry.comment.author}>{formatRelativeTime(entry.occurred_at)}</Byline>
            <Text preset="body">{entry.comment.body}</Text>
          </Card>
        ) : (
          <View key={`u${entry.commit.sha}`} style={styles.update}>
            <View style={styles.updateSummary}>
              <IconLabel icon="edit-note" label={`${entry.commit.author.username}さんがアレンジを更新: ${entry.commit.message}`} />
            </View>
            <Text preset="meta">{formatRelativeTime(entry.occurred_at)}</Text>
          </View>
        )
      )}
      {pullRequest.permissions.comment ? (
        <FormProvider {...commentForm}>
          <TextField name="body" placeholder="例）砂糖はそのままにしてくれたら取り込みます" multiline maxLength={MAX_COMMENT_LENGTH} />
          <Button label="コメントする" onPress={sendComment} isLoading={commentForm.isSubmitting} style={styles.commentButton} />
        </FormProvider>
      ) : (
        <Text preset="meta">コメントするにはログインしてください。</Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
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
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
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
    color: colors.outline,
    textDecorationLine: "line-through",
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
  updateSummary: {
    flexShrink: 1,
  },
  commentButton: {
    alignSelf: "flex-start",
  },
});
