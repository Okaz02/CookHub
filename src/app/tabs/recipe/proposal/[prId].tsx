import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { colors } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import { ApiError, errorStatus } from "../../../../lib/api";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { formatCommitDate, TASTE_LABEL } from "../../../../lib/api-recipe";
import { closePullRequest, getPullRequest, mergePullRequest, PULL_REQUEST_STATUS_LABEL } from "../../../../lib/api-pull-request";
import { confirmAction } from "../../../../lib/confirm";
import { RecipeChangesView } from "../../../../components/RecipeChangesView";
import { ProposerSummary } from "../../../../components/ProposerSummary";
import { Badge } from "../../../../components/Chip";
import { Button } from "../../../../components/Button";
import { NutritionChange } from "../../../../components/NutritionSummary";
import { ProposalThread } from "../../../../components/ProposalThread";

function loadErrorMessage(error: unknown) {
  switch (errorStatus(error)) {
    case 403:
      return "この提案は閲覧できません。";
    case 404:
      return "提案が見つかりませんでした。";
    default:
      return "提案の取得に失敗しました。";
  }
}

export default function ProposalDetail() {
  const { prId } = useLocalSearchParams<{ prId: string }>();
  const pullRequestId = Number(prId);
  const router = useRouter();
  const { token } = useAuth();

  const fetchPullRequest = useCallback(
    () => getPullRequest(pullRequestId, token).then((res) => res.data),
    [pullRequestId, token]
  );
  const { data: pullRequest, error, isLoading, reload } = useFocusedRequest(fetchPullRequest);
  const [actionMessage, setActionMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleMerge() {
    if (!token || !pullRequest) return;
    const confirmed = await confirmAction(
      "この提案を取り込みますか？",
      "上の変更があなたのレシピに反映されます。あとから変更履歴で元に戻せます。",
      "取り込む",
      false
    );
    if (!confirmed) return;
    setIsSubmitting(true);
    setActionMessage("");
    try {
      await mergePullRequest(pullRequest.id, pullRequest.source_head, token);
      setActionMessage("取り込みました。");
      reload();
    } catch (mergeError) {
      setActionMessage(mergeError instanceof ApiError && mergeError.status === 409 ? mergeError.message : "取り込みに失敗しました。");
      if (errorStatus(mergeError) === 409) reload();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleClose() {
    if (!token || !pullRequest) return;
    if (!(await confirmAction("この提案を見送りますか？", "レシピは変更されません。", "見送る"))) return;
    setIsSubmitting(true);
    setActionMessage("");
    try {
      await closePullRequest(pullRequest.id, token);
      setActionMessage("見送りました。");
      reload();
    } catch (closeError) {
      setActionMessage(errorStatus(closeError) === 409 ? "この提案は既に対応済みです。" : "見送りに失敗しました。");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading && !pullRequest) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  if (error || !pullRequest) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{loadErrorMessage(error)}</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "改良提案" }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Badge label={PULL_REQUEST_STATUS_LABEL[pullRequest.status]} />
        <Text style={styles.title}>{pullRequest.title}</Text>
        <Text style={styles.meta}>{formatCommitDate(pullRequest.created_at)}</Text>
        {pullRequest.content ? <Text style={styles.body}>{pullRequest.content}</Text> : null}

        <ProposerSummary proposer={pullRequest.proposer} />

        <View style={styles.linkRow}>
          <Button
            label={`元のレシピ「${pullRequest.target_title ?? "非公開のレシピ"}」`}
            icon="restaurant"
            variant="text"
            style={styles.link}
            onPress={() => router.push(`/tabs/recipe/${pullRequest.target_recipe_id}`)}
          />
          <Button
            label={`アレンジ「${pullRequest.source_title ?? "非公開のアレンジ"}」`}
            icon="fork-right"
            variant="text"
            style={styles.link}
            onPress={() => router.push(`/tabs/recipe/${pullRequest.source_recipe_id}`)}
          />
        </View>

        {pullRequest.issues.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>この提案が応える「作ってみた」</Text>
            {pullRequest.issues.map((issue) => (
              <Text key={issue.id} style={styles.body}>
                {issue.author.username}さん:{" "}
                {[
                  issue.saltiness ? `塩気 ${TASTE_LABEL.saltiness[issue.saltiness]}` : null,
                  issue.sweetness ? `甘さ ${TASTE_LABEL.sweetness[issue.sweetness]}` : null,
                  issue.content,
                ]
                  .filter(Boolean)
                  .join("・")}
                {issue.status === "closed" ? "（対応済み）" : ""}
              </Text>
            ))}
          </View>
        ) : null}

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

        {actionMessage ? <Text style={styles.actionMessage}>{actionMessage}</Text> : null}

        {pullRequest.permissions.merge || pullRequest.permissions.close ? (
          <View style={styles.buttonRow}>
            {pullRequest.permissions.close ? (
              <Button label="見送る" variant="subtle" size="large" onPress={handleClose} disabled={isSubmitting} style={styles.closeButton} />
            ) : null}
            {pullRequest.permissions.merge ? (
              <Button label="取り込む" size="large" onPress={handleMerge} loading={isSubmitting} style={styles.mergeButton} />
            ) : null}
          </View>
        ) : null}

        <View style={styles.section}>
          <ProposalThread pullRequestId={pullRequest.id} token={token} canComment={pullRequest.permissions.comment} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.surface,
    padding: 24,
  },
  errorText: {
    color: colors.error,
    textAlign: "center",
  },
  content: {
    padding: 16,
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.primary,
  },
  meta: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  body: {
    fontSize: 13,
    color: colors.onSurface,
    lineHeight: 20,
  },
  linkRow: {
    gap: 6,
  },
  link: {
    alignSelf: "flex-start",
  },
  section: {
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  actionMessage: {
    fontSize: 12,
    color: colors.mutedForest,
    textAlign: "center",
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
  },
  closeButton: {
    flex: 1,
  },
  mergeButton: {
    flex: 1.5,
  },
});
