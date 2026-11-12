import { useCallback, useState } from "react";
import { Text, View, Image, Pressable, ScrollView, ActivityIndicator, StyleSheet, TextInput } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import {
  deleteRecipe,
  environmentKey,
  forkRecipe,
  formatEnvironment,
  formatIngredientAmount,
  formatRelativeTime,
  clampServings,
  getForkTypeLabel,
  getRecipe,
  getRecipeFamily,
  getRecipeServings,
  scaleIngredientAmount,
  getRecipeStateNotice,
  isDraftStatus,
  setRecipeStar,
  type FamilyNode,
  type ForkType,
} from "../../../../lib/api-recipe";
import { RecipeStateBadges } from "../../../../components/RecipeStateBadges";
import { RecipeMembers } from "../../../../components/RecipeMembers";
import {
  createPullRequest,
  listPullRequests,
  PULL_REQUEST_STATUS_LABEL,
  type PullRequest,
} from "../../../../lib/api-pull-request";
import { errorStatus } from "../../../../lib/api";
import { confirmAction } from "../../../../lib/confirm";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";

function loadErrorMessage(error: unknown) {
  switch (errorStatus(error)) {
    case 403:
      return "このレシピは閲覧できません。下書き、または公開範囲が「メンバーのみ」に設定されていて、あなたはメンバーではありません。";
    case 404:
      return "レシピが見つかりませんでした。";
    default:
      return "レシピの取得に失敗しました。";
  }
}

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipeId = Number(id);
  const router = useRouter();
  const { token, account } = useAuth();

  const fetchDetail = useCallback(
    () =>
      Promise.all([
        getRecipe(recipeId, token).then((res) => res.data),
        getRecipeFamily(recipeId, token)
          .then((res) => res.data.nodes)
          .catch((): FamilyNode[] => []),
        listPullRequests(recipeId, token)
          .then((res) => res.data)
          .catch((): PullRequest[] => []),
      ]).then(([recipe, familyNodes, pullRequests]) => ({ recipe, familyNodes, pullRequests })),
    [recipeId, token]
  );
  const { data, error, isLoading, setData } = useFocusedRequest(fetchDetail);
  const recipe = data?.recipe ?? null;
  const familyNodes = data?.familyNodes ?? [];
  const pullRequests = data?.pullRequests ?? [];
  const [actionMessage, setActionMessage] = useState("");
  const [forkingType, setForkingType] = useState<Exclude<ForkType, "original"> | null>(null);
  const [isStarring, setIsStarring] = useState(false);
  // 閲覧者が選んだ人数。null のときはレシピ本来の人数で表示する
  const [viewServings, setViewServings] = useState<number | null>(null);

  const [showProposeForm, setShowProposeForm] = useState(false);
  const [proposeTitle, setProposeTitle] = useState("");
  const [proposeContent, setProposeContent] = useState("");
  const [isProposing, setIsProposing] = useState(false);
  const [proposeResult, setProposeResult] = useState("");

  async function handleDelete() {
    if (!token || !recipe) return;
    const confirmed = await confirmAction("レシピを削除しますか？", "この操作は取り消せません。", "削除する");
    if (!confirmed) return;
    try {
      await deleteRecipe(recipe.id, token);
      router.replace("/tabs/post");
    } catch {
      setActionMessage("削除に失敗しました。");
    }
  }

  async function handleFork(forkType: Exclude<ForkType, "original">) {
    if (!token || !recipe) {
      router.push("/login");
      return;
    }
    setForkingType(forkType);
    setActionMessage("");
    try {
      const res = await forkRecipe(recipe.id, { fork_type: forkType }, token);
      router.push({ pathname: "/tabs/post/write", params: { id: String(res.data.id) } });
    } catch (error) {
      if (errorStatus(error) === 409) {
        setActionMessage("同じ名前のレシピを既に持っています。自分のレシピの名前を変えてからもう一度お試しください。");
      } else {
        setActionMessage(`${getForkTypeLabel(forkType)}に失敗しました。`);
      }
    } finally {
      setForkingType(null);
    }
  }

  async function handleToggleStar() {
    if (!token || !recipe) {
      router.push("/login");
      return;
    }
    setIsStarring(true);
    setActionMessage("");
    try {
      const res = await setRecipeStar(recipe.id, !recipe.starred, token);
      setData((prev) =>
        prev && { ...prev, recipe: { ...prev.recipe, starred: res.data.starred, stars_count: res.data.stars_count } }
      );
    } catch {
      setActionMessage("いいねに失敗しました。");
    } finally {
      setIsStarring(false);
    }
  }

  async function handlePropose() {
    if (!token || !recipe || !proposeTitle.trim()) return;
    setIsProposing(true);
    setProposeResult("");
    try {
      await createPullRequest(recipe.id, { title: proposeTitle, content: proposeContent || undefined }, token);
      setProposeResult("作者に送りました。返事はプロフィールの「送った提案」で確認できます。");
      setProposeTitle("");
      setProposeContent("");
    } catch (error) {
      if (errorStatus(error) === 400) {
        setProposeResult("このレシピはアレンジではないため送れません。");
      } else if (errorStatus(error) === 403) {
        setProposeResult("元レシピが非公開になっているため送れません。");
      } else {
        setProposeResult("送信に失敗しました。");
      }
    } finally {
      setIsProposing(false);
    }
  }

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  if (error || !recipe) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{loadErrorMessage(error)}</Text>
      </View>
    );
  }

  const isOwner = recipe.permissions.admin;
  // 共同編集者も含むメンバー。編集・メンバー一覧はメンバー、削除・公開範囲・招待はオーナーだけ
  const canEdit = recipe.permissions.push;
  const stateNotice = getRecipeStateNotice(recipe);
  const parent = familyNodes.find((node) => node.id === recipe.parent_recipe_id);
  const derivedCount = familyNodes.filter((node) => node.tree_parent_id === recipe.id).length;
  const currentEnvironmentKey = environmentKey(recipe.environment);
  const otherEnvironments = familyNodes.filter(
    (node) => node.id !== recipe.id && environmentKey(node.environment) !== currentEnvironmentKey
  );
  const openPullRequests = pullRequests.filter((pullRequest) => pullRequest.status === "open");
  const closedPullRequests = pullRequests.filter((pullRequest) => pullRequest.status !== "open");
  const baseServings = getRecipeServings(recipe.environment);
  const shownServings = viewServings ?? baseServings ?? 1;
  const servingRatio = baseServings ? shownServings / baseServings : 1;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: recipe.title }} />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {recipe.thumbnail ? (
          <Image style={styles.thumbnail} source={{ uri: recipe.thumbnail }} />
        ) : (
          <View style={[styles.thumbnail, styles.thumbnailPlaceholder]} />
        )}

        <View style={styles.titleRow}>
          <View style={styles.titleGroup}>
            <Text style={styles.title}>{recipe.title}</Text>
            <Text style={styles.subtitle}>{recipe.owner.username}</Text>
          </View>
          <Pressable style={styles.starButton} onPress={handleToggleStar} disabled={isStarring}>
            <MaterialIcons
              name={recipe.starred ? "favorite" : "favorite-border"}
              size={20}
              color={recipe.starred ? colors.error : colors.outline}
            />
            <Text style={styles.starCount}>{recipe.stars_count}</Text>
          </Pressable>
        </View>

        <RecipeStateBadges recipe={recipe} />

        {canEdit && stateNotice ? (
          <View style={styles.stateNotice}>
            <MaterialIcons
              name={isDraftStatus(recipe.recipe_status) ? "edit-note" : "lock"}
              size={16}
              color={colors.dustyRose}
            />
            <Text style={styles.stateNoticeText}>{stateNotice}</Text>
          </View>
        ) : null}

        {recipe.is_fork ? (
          <Pressable
            style={styles.forkNotice}
            disabled={!parent}
            onPress={() => parent && router.push(`/tabs/recipe/${parent.id}`)}
          >
            <MaterialIcons name="fork-right" size={16} color={colors.mutedForest} />
            <Text style={styles.forkNoticeText}>
              {getForkTypeLabel(recipe.fork_type)}・元レシピ
              {parent ? `「${parent.title}」（${parent.owner.username}）` : "（非公開または削除済み）"}
            </Text>
          </Pressable>
        ) : null}

        {recipe.description ? <Text style={styles.description}>{recipe.description}</Text> : null}

        {actionMessage ? <Text style={styles.errorText}>{actionMessage}</Text> : null}

        <View style={styles.actionRow}>
          <Pressable
            style={styles.actionButton}
            onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits`)}
          >
            <MaterialIcons name="history" size={16} color={colors.roastedBean} />
            <Text style={styles.actionButtonText}>変更履歴</Text>
          </Pressable>
          <Pressable
            style={styles.actionButton}
            onPress={() => router.push(`/tabs/recipe/${recipe.id}/family`)}
          >
            <MaterialIcons name="account-tree" size={16} color={colors.roastedBean} />
            <Text style={styles.actionButtonText}>家系図{derivedCount > 0 ? `（派生 ${derivedCount}）` : ""}</Text>
          </Pressable>
          {canEdit ? (
            <Pressable
              style={styles.forkButton}
              onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: String(recipe.id) } })}
            >
              <MaterialIcons name="edit" size={16} color={colors.linenCream} />
              <Text style={styles.forkButtonText}>編集する</Text>
            </Pressable>
          ) : null}
          {isOwner ? (
            <Pressable style={styles.deleteButton} onPress={handleDelete}>
              <MaterialIcons name="delete-outline" size={16} color={colors.error} />
            </Pressable>
          ) : null}
        </View>

        {!canEdit ? (
          <View style={styles.actionRow}>
            <Pressable style={styles.forkButton} onPress={() => handleFork("arrange")} disabled={forkingType !== null}>
              {forkingType === "arrange" ? (
                <ActivityIndicator size="small" color={colors.linenCream} />
              ) : (
                <>
                  <MaterialIcons name="fork-right" size={16} color={colors.linenCream} />
                  <Text style={styles.forkButtonText}>アレンジする</Text>
                </>
              )}
            </Pressable>
            <Pressable style={styles.actionButton} onPress={() => handleFork("port")} disabled={forkingType !== null}>
              {forkingType === "port" ? (
                <ActivityIndicator size="small" color={colors.roastedBean} />
              ) : (
                <>
                  <MaterialIcons name="swap-horiz" size={16} color={colors.roastedBean} />
                  <Text style={styles.actionButtonText}>人数・環境を変えて移植</Text>
                </>
              )}
            </Pressable>
          </View>
        ) : null}

        {isOwner && recipe.is_fork ? (
          <View style={styles.section}>
            <Pressable style={styles.sectionToggle} onPress={() => setShowProposeForm((v) => !v)}>
              <MaterialIcons name="send" size={16} color={colors.mutedForest} />
              <Text style={styles.sectionTitle}>元レシピの作者に送る</Text>
            </Pressable>
            {showProposeForm ? (
              <View style={styles.formCard}>
                <Text style={styles.formHint}>
                  このアレンジの材料・手順を元レシピの作者に提案します。作者が「取り込む」を押すと元レシピに反映されます。
                </Text>
                <TextInput
                  style={styles.formInput}
                  value={proposeTitle}
                  onChangeText={setProposeTitle}
                  placeholder="何を変えましたか？（必須・例: 砂糖を半分に）"
                />
                <TextInput
                  style={styles.formInput}
                  value={proposeContent}
                  onChangeText={setProposeContent}
                  placeholder="なぜ変えましたか？（任意・例: 家族に甘すぎると言われたので）"
                  multiline
                />
                <Pressable style={styles.formSubmitButton} onPress={handlePropose} disabled={isProposing}>
                  {isProposing ? (
                    <ActivityIndicator size="small" color={colors.linenCream} />
                  ) : (
                    <Text style={styles.formSubmitButtonText}>作者に送る</Text>
                  )}
                </Pressable>
                {proposeResult ? <Text style={styles.formResultText}>{proposeResult}</Text> : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {canEdit && token ? (
          <RecipeMembers
            recipeId={recipe.id}
            token={token}
            currentUserId={account?.user_id ?? null}
            isOwner={isOwner}
            onLeft={() => router.replace("/tabs/post")}
          />
        ) : null}

        {pullRequests.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {isOwner ? "届いた改良提案" : "このレシピへの改良提案"}
              {openPullRequests.length > 0 ? `（返事待ち ${openPullRequests.length}）` : ""}
            </Text>
            {[...openPullRequests, ...closedPullRequests].map((pullRequest) => (
              <Pressable
                key={pullRequest.id}
                style={styles.listRow}
                onPress={() => router.push(`/tabs/recipe/proposal/${pullRequest.id}`)}
              >
                <MaterialIcons
                  name={pullRequest.status === "open" ? "mark-email-unread" : "drafts"}
                  size={18}
                  color={pullRequest.status === "open" ? colors.dustyRose : colors.outline}
                />
                <View style={styles.listRowInfo}>
                  <Text style={styles.listRowTitle}>{pullRequest.title}</Text>
                  <Text style={styles.listRowMeta}>
                    {pullRequest.proposer.username}さん ・ {formatRelativeTime(pullRequest.created_at)} ・{" "}
                    {PULL_REQUEST_STATUS_LABEL[pullRequest.status]}
                  </Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={colors.outline} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {recipe.environment.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>必須環境</Text>
            {recipe.environment.map((item, index) => (
              <View key={item.id ?? index} style={styles.envRow}>
                <Text style={styles.envKey}>{item.key_name}</Text>
                <Text style={styles.envValue}>{item.value}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {otherEnvironments.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>ほかの環境・人数で作る</Text>
            {otherEnvironments.map((node) => (
              <Pressable key={node.id} style={styles.listRow} onPress={() => router.push(`/tabs/recipe/${node.id}`)}>
                <MaterialIcons name="swap-horiz" size={18} color={colors.mutedForest} />
                <View style={styles.listRowInfo}>
                  <Text style={styles.listRowTitle}>{formatEnvironment(node.environment) || "必須環境の指定なし"}</Text>
                  <Text style={styles.listRowMeta}>
                    {node.title}（{node.owner.username}・{getForkTypeLabel(node.fork_type)}）
                  </Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={colors.outline} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {recipe.ingredients.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.ingredientHeaderRow}>
              <Text style={styles.sectionTitle}>材料</Text>
              {baseServings ? (
                <View style={styles.servingStepper}>
                  <Pressable
                    style={styles.servingStepperButton}
                    onPress={() => setViewServings(clampServings(shownServings - 1))}
                  >
                    <MaterialIcons name="remove" size={16} color={colors.roastedBean} />
                  </Pressable>
                  <Text style={styles.servingStepperText}>{shownServings}人分</Text>
                  <Pressable
                    style={styles.servingStepperButton}
                    onPress={() => setViewServings(clampServings(shownServings + 1))}
                  >
                    <MaterialIcons name="add" size={16} color={colors.roastedBean} />
                  </Pressable>
                </View>
              ) : null}
            </View>
            {baseServings && servingRatio !== 1 ? (
              <Pressable style={styles.servingNotice} onPress={() => setViewServings(null)}>
                <Text style={styles.servingNoticeText}>
                  元のレシピ（{baseServings}人分）から換算しています
                </Text>
                <Text style={styles.servingNoticeReset}>元に戻す</Text>
              </Pressable>
            ) : null}
            {recipe.ingredients.map((item, index) => (
              <View key={item.id ?? index} style={styles.ingredientRow}>
                <Text style={styles.ingredientName}>{item.name}</Text>
                <Text style={styles.ingredientAmount}>
                  {formatIngredientAmount({ ...item, amount: scaleIngredientAmount(item.amount, servingRatio) ?? null }) ||
                    "適量"}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {recipe.steps.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>作り方</Text>
            {recipe.steps.map((step, index) => (
              <View key={step.id ?? index} style={styles.stepRow}>
                <View style={styles.stepNumberCircle}>
                  <Text style={styles.stepNumberText}>{index + 1}</Text>
                </View>
                {step.image_url ? <Image style={styles.stepImage} source={{ uri: step.image_url }} /> : null}
                <Text style={styles.stepBody}>{step.body}</Text>
              </View>
            ))}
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
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  thumbnail: {
    width: "100%",
    height: 200,
    borderRadius: 16,
  },
  thumbnailPlaceholder: {
    backgroundColor: colors.surfaceContainer,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  titleGroup: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.primary,
  },
  subtitle: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  starButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  starCount: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.onSurface,
  },
  stateNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerLow,
  },
  stateNoticeText: {
    flex: 1,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  forkNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  forkNoticeText: {
    fontSize: 12,
    color: colors.mutedForest,
    textDecorationLine: "underline",
  },
  description: {
    fontSize: 14,
    color: colors.onSurface,
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.roastedBean,
  },
  forkButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.roastedBean,
  },
  forkButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.linenCream,
  },
  deleteButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(186,26,26,0.4)",
    backgroundColor: colors.surfaceContainerLowest,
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
  sectionToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  formCard: {
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  formHint: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  formInput: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.onSurface,
  },
  formSubmitButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.roastedBean,
  },
  formSubmitButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.linenCream,
  },
  formResultText: {
    fontSize: 12,
    color: colors.mutedForest,
    textAlign: "center",
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  listRowInfo: {
    flex: 1,
    gap: 2,
  },
  listRowTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  listRowMeta: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  envRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  envKey: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  envValue: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.onSurface,
  },
  ingredientHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  servingStepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  servingStepperButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: "center",
    justifyContent: "center",
  },
  servingStepperText: {
    minWidth: 48,
    textAlign: "center",
    fontSize: 13,
    fontWeight: "600",
    color: colors.roastedBean,
  },
  servingNotice: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.surfaceContainerLow,
  },
  servingNoticeText: {
    fontSize: 11,
    color: colors.mutedForest,
  },
  servingNoticeReset: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.roastedBean,
  },
  ingredientRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  ingredientName: {
    fontSize: 13,
    color: colors.onSurface,
  },
  ingredientAmount: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  stepRow: {
    gap: 8,
  },
  stepNumberCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.roastedBean,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.linenCream,
  },
  stepImage: {
    width: "100%",
    height: 160,
    borderRadius: 12,
  },
  stepBody: {
    fontSize: 13,
    color: colors.onSurface,
    lineHeight: 20,
  },
});
