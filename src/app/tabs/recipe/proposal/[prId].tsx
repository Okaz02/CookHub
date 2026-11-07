import { useCallback, useState } from "react";
import { Text, View, Pressable, ScrollView, ActivityIndicator, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import { errorStatus } from "../../../../lib/api";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { formatCommitDate } from "../../../../lib/api-recipe";
import {
  closePullRequest,
  getPullRequest,
  mergePullRequest,
  PULL_REQUEST_STATUS_LABEL,
} from "../../../../lib/api-pull-request";
import { confirmAction } from "../../../../lib/confirm";
import { RecipeCompare } from "../../../../components/RecipeCompare";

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
      "提案の材料・手順・必須環境・説明があなたのレシピに反映されます。あとから変更履歴で元に戻せます。",
      "取り込む",
      false
    );
    if (!confirmed) return;
    setIsSubmitting(true);
    setActionMessage("");
    try {
      await mergePullRequest(pullRequest.id, pullRequest.after_digest, token);
      setActionMessage("取り込みました。");
      reload();
    } catch (mergeError) {
      if (errorStatus(mergeError) === 409 && mergeError instanceof Error) {
        setActionMessage(mergeError.message);
        reload();
      } else {
        setActionMessage("取り込みに失敗しました。");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleClose() {
    if (!token || !pullRequest) return;
    const confirmed = await confirmAction("この提案を見送りますか？", "レシピは変更されません。", "見送る");
    if (!confirmed) return;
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

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  if (error || !pullRequest) {
    const status = errorStatus(error);
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>
          {status === 403
            ? "この提案は閲覧できません。"
            : status === 404
              ? "提案が見つかりませんでした。"
              : "提案の取得に失敗しました。"}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "改良提案" }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statusBadge}>
          <Text style={styles.statusBadgeText}>{PULL_REQUEST_STATUS_LABEL[pullRequest.status]}</Text>
        </View>
        <Text style={styles.title}>{pullRequest.title}</Text>
        <Text style={styles.meta}>
          {pullRequest.proposer.username}さんからの提案 ・ {formatCommitDate(pullRequest.created_at)}
        </Text>
        {pullRequest.content ? <Text style={styles.body}>{pullRequest.content}</Text> : null}

        <View style={styles.linkRow}>
          <Pressable style={styles.link} onPress={() => router.push(`/tabs/recipe/${pullRequest.target_recipe_id}`)}>
            <MaterialIcons name="restaurant" size={14} color={colors.mutedForest} />
            <Text style={styles.linkText}>元レシピ「{pullRequest.target_title ?? "非公開のレシピ"}」</Text>
          </Pressable>
          <Pressable style={styles.link} onPress={() => router.push(`/tabs/recipe/${pullRequest.source_recipe_id}`)}>
            <MaterialIcons name="fork-right" size={14} color={colors.mutedForest} />
            <Text style={styles.linkText}>アレンジ「{pullRequest.source_title ?? "非公開のアレンジ"}」</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>何が変わる？</Text>
          <RecipeCompare
            before={pullRequest.before}
            after={pullRequest.after}
            beforeLabel="いまの元レシピ"
            afterLabel="提案されたアレンジ"
          />
        </View>

        {actionMessage ? <Text style={styles.actionMessage}>{actionMessage}</Text> : null}

        {pullRequest.permissions.merge || pullRequest.permissions.close ? (
          <View style={styles.buttonRow}>
            {pullRequest.permissions.close ? (
              <Pressable style={styles.secondaryButton} onPress={handleClose} disabled={isSubmitting}>
                <Text style={styles.secondaryButtonText}>見送る</Text>
              </Pressable>
            ) : null}
            {pullRequest.permissions.merge ? (
              <Pressable style={styles.primaryButton} onPress={handleMerge} disabled={isSubmitting}>
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={colors.linenCream} />
                ) : (
                  <Text style={styles.primaryButtonText}>取り込む</Text>
                )}
              </Pressable>
            ) : null}
          </View>
        ) : null}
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
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.surfaceContainerHigh,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.roastedBean,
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
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  linkText: {
    fontSize: 12,
    color: colors.mutedForest,
    textDecorationLine: "underline",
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
  secondaryButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.roastedBean,
  },
  primaryButton: {
    flex: 1.5,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.roastedBean,
  },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.linenCream,
  },
});
