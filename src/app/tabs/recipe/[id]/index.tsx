import { useCallback, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import {
  clampServings,
  deleteRecipe,
  forkRecipe,
  formatIngredientAmount,
  formatRelativeTime,
  formatSetup,
  getRecipe,
  getRecipeFamily,
  scaleIngredientAmount,
  setRecipeStar,
  VARIANT_LABEL,
  type FamilyNode,
} from "../../../../lib/api-recipe";
import {
  createPullRequest,
  listPullRequests,
  PULL_REQUEST_STATUS_LABEL,
  type PullRequest,
} from "../../../../lib/api-pull-request";
import { errorStatus } from "../../../../lib/api";
import { confirmAction } from "../../../../lib/confirm";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { RecipeBadges } from "../../../../components/RecipeBadges";
import { RecipeMembers } from "../../../../components/RecipeMembers";
import { Avatar } from "../../../../components/Avatar";
import { ProposerSummary } from "../../../../components/ProposerSummary";

function loadErrorMessage(error: unknown) {
  switch (errorStatus(error)) {
    case 403:
      return "このレシピは非公開です。";
    case 404:
      return "レシピが見つかりませんでした。";
    default:
      return "レシピの取得に失敗しました。";
  }
}

function proposeErrorMessage(error: unknown) {
  switch (errorStatus(error)) {
    case 400:
      return "元のレシピから変えたところがないため送れません。";
    case 403:
      return "元のレシピが非公開になっているため送れません。";
    default:
      return "送信に失敗しました。";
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
  const [isForking, setIsForking] = useState(false);
  const [isStarring, setIsStarring] = useState(false);
  const [viewServings, setViewServings] = useState<number | null>(null);
  const [showProposeForm, setShowProposeForm] = useState(false);
  const [proposeTitle, setProposeTitle] = useState("");
  const [proposeContent, setProposeContent] = useState("");
  const [isProposing, setIsProposing] = useState(false);
  const [proposeResult, setProposeResult] = useState("");

  async function handleDelete() {
    if (!token || !recipe) return;
    if (!(await confirmAction("レシピを削除しますか？", "この操作は取り消せません。", "削除する"))) return;
    try {
      await deleteRecipe(recipe.id, token);
      router.replace("/tabs/post");
    } catch {
      setActionMessage("削除に失敗しました。");
    }
  }

  async function handleFork() {
    if (!token || !recipe) {
      router.push("/login");
      return;
    }
    setIsForking(true);
    setActionMessage("");
    try {
      const res = await forkRecipe(recipe.id, token);
      router.push({ pathname: "/tabs/post/write", params: { id: String(res.data.id) } });
    } catch {
      setActionMessage("アレンジを作れませんでした。");
    } finally {
      setIsForking(false);
    }
  }

  async function handleToggleStar() {
    if (!token || !recipe) {
      router.push("/login");
      return;
    }
    setIsStarring(true);
    try {
      const res = await setRecipeStar(recipe.id, !recipe.starred, token);
      setData((prev) => prev && { ...prev, recipe: { ...prev.recipe, ...res.data } });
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
      setProposeResult("送りました。返事はプロフィールの「送った提案」で確認できます。");
      setProposeTitle("");
      setProposeContent("");
    } catch (proposeError) {
      setProposeResult(proposeErrorMessage(proposeError));
    } finally {
      setIsProposing(false);
    }
  }

  if (isLoading && !recipe) {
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
  const isMember = recipe.permissions.push;
  const derivedCount = familyNodes.filter((node) => node.tree_parent_id === recipe.id).length;
  const currentSetup = formatSetup(recipe);
  const otherSetups = familyNodes.filter((node) => node.id !== recipe.id && formatSetup(node) !== currentSetup);
  const openCount = pullRequests.filter((pullRequest) => pullRequest.status === "open").length;
  const baseServings = recipe.servings;
  const shownServings = viewServings ?? baseServings ?? 1;
  const servingRatio = baseServings ? shownServings / baseServings : 1;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: recipe.title }} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {recipe.thumbnail ? (
          <Image style={styles.thumbnail} source={{ uri: recipe.thumbnail }} />
        ) : (
          <View style={[styles.thumbnail, styles.thumbnailPlaceholder]} />
        )}

        <View style={styles.titleRow}>
          <Text style={styles.title}>{recipe.title}</Text>
          <Pressable style={styles.starButton} onPress={handleToggleStar} disabled={isStarring}>
            <MaterialIcons
              name={recipe.starred ? "favorite" : "favorite-border"}
              size={20}
              color={recipe.starred ? colors.error : colors.outline}
            />
            <Text style={styles.starCount}>{recipe.stars_count}</Text>
          </Pressable>
        </View>

        <Pressable style={styles.ownerRow} onPress={() => router.push(`/tabs/user/${recipe.owner.username}`)}>
          <Avatar user={recipe.owner} size={28} />
          <Text style={styles.ownerName}>{recipe.owner.username}</Text>
          <Text style={styles.meta}>・ {formatRelativeTime(recipe.updated_at)}</Text>
        </Pressable>

        <RecipeBadges recipe={recipe} />

        {recipe.is_fork ? (
          <Pressable
            style={styles.notice}
            disabled={!recipe.parent}
            onPress={() => recipe.parent && router.push(`/tabs/recipe/${recipe.parent.id}`)}
          >
            <MaterialIcons name="fork-right" size={16} color={colors.mutedForest} />
            <Text style={styles.noticeText}>
              {recipe.parent
                ? `${recipe.parent.owner.username}さんの「${recipe.parent.title}」の${VARIANT_LABEL[recipe.variant]}`
                : "元のレシピは非公開か削除されています"}
            </Text>
          </Pressable>
        ) : null}

        {recipe.description ? <Text style={styles.description}>{recipe.description}</Text> : null}
        {actionMessage ? <Text style={styles.errorText}>{actionMessage}</Text> : null}

        <View style={styles.actionRow}>
          <Pressable style={styles.actionButton} onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits`)}>
            <MaterialIcons name="history" size={16} color={colors.roastedBean} />
            <Text style={styles.actionButtonText}>変更履歴</Text>
          </Pressable>
          <Pressable style={styles.actionButton} onPress={() => router.push(`/tabs/recipe/${recipe.id}/family`)}>
            <MaterialIcons name="account-tree" size={16} color={colors.roastedBean} />
            <Text style={styles.actionButtonText}>家系図{derivedCount > 0 ? `（${derivedCount}）` : ""}</Text>
          </Pressable>
          {isOwner ? (
            <Pressable style={styles.iconButton} onPress={handleDelete}>
              <MaterialIcons name="delete-outline" size={18} color={colors.error} />
            </Pressable>
          ) : null}
        </View>

        {isMember ? (
          <Pressable
            style={styles.primaryButton}
            onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: String(recipe.id) } })}
          >
            <MaterialIcons name="edit" size={16} color={colors.linenCream} />
            <Text style={styles.primaryButtonText}>編集する</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.primaryButton} onPress={handleFork} disabled={isForking}>
            {isForking ? (
              <ActivityIndicator size="small" color={colors.linenCream} />
            ) : (
              <>
                <MaterialIcons name="fork-right" size={16} color={colors.linenCream} />
                <Text style={styles.primaryButtonText}>アレンジする</Text>
              </>
            )}
          </Pressable>
        )}

        {isOwner && recipe.is_fork && recipe.parent ? (
          <View style={styles.section}>
            <Pressable style={styles.sectionToggle} onPress={() => setShowProposeForm((visible) => !visible)}>
              <MaterialIcons name="send" size={16} color={colors.mutedForest} />
              <Text style={styles.sectionTitle}>元のレシピに改良を提案する</Text>
            </Pressable>
            {showProposeForm ? (
              <View style={styles.formCard}>
                <Text style={styles.hint}>
                  このアレンジで変えたところを{recipe.parent.owner.username}さんに提案します。取り込まれると元のレシピに反映されます。
                </Text>
                <TextInput
                  style={styles.input}
                  value={proposeTitle}
                  onChangeText={setProposeTitle}
                  placeholder="何を変えましたか？（例: 砂糖を半分に）"
                />
                <TextInput
                  style={[styles.input, styles.multiline]}
                  value={proposeContent}
                  onChangeText={setProposeContent}
                  placeholder="なぜ変えましたか？（任意）"
                  multiline
                />
                <Pressable style={styles.primaryButton} onPress={handlePropose} disabled={isProposing}>
                  {isProposing ? (
                    <ActivityIndicator size="small" color={colors.linenCream} />
                  ) : (
                    <Text style={styles.primaryButtonText}>提案を送る</Text>
                  )}
                </Pressable>
                {proposeResult ? <Text style={styles.hint}>{proposeResult}</Text> : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {isMember && token ? (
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
              {openCount > 0 ? `（返事待ち ${openCount}）` : ""}
            </Text>
            {pullRequests.map((pullRequest) => (
              <Pressable
                key={pullRequest.id}
                style={styles.listRow}
                onPress={() => router.push(`/tabs/recipe/proposal/${pullRequest.id}`)}
              >
                <View style={styles.listRowInfo}>
                  <Text style={styles.listRowTitle}>{pullRequest.title}</Text>
                  <ProposerSummary proposer={pullRequest.proposer} compact />
                  <Text style={styles.meta}>
                    {formatRelativeTime(pullRequest.created_at)} ・ {PULL_REQUEST_STATUS_LABEL[pullRequest.status]}
                  </Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={colors.outline} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {recipe.tools.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>使う調理器具</Text>
            <View style={styles.chips}>
              {recipe.tools.map((tool) => (
                <View key={tool} style={styles.chip}>
                  <Text style={styles.chipText}>{tool}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {otherSetups.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>ほかの人数・器具で作る</Text>
            {otherSetups.map((node) => (
              <Pressable key={node.id} style={styles.listRow} onPress={() => router.push(`/tabs/recipe/${node.id}`)}>
                <MaterialIcons name="swap-horiz" size={18} color={colors.mutedForest} />
                <View style={styles.listRowInfo}>
                  <Text style={styles.listRowTitle}>{formatSetup(node) || "指定なし"}</Text>
                  <Text style={styles.meta}>
                    {node.title}（{node.owner.username}）
                  </Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={colors.outline} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {recipe.ingredients.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.ingredientHeader}>
              <Text style={styles.sectionTitle}>材料</Text>
              {baseServings ? (
                <View style={styles.stepper}>
                  <Pressable style={styles.stepperButton} onPress={() => setViewServings(clampServings(shownServings - 1))}>
                    <MaterialIcons name="remove" size={16} color={colors.roastedBean} />
                  </Pressable>
                  <Text style={styles.stepperText}>{shownServings}人分</Text>
                  <Pressable style={styles.stepperButton} onPress={() => setViewServings(clampServings(shownServings + 1))}>
                    <MaterialIcons name="add" size={16} color={colors.roastedBean} />
                  </Pressable>
                </View>
              ) : null}
            </View>
            {baseServings && servingRatio !== 1 ? (
              <Pressable style={styles.servingNotice} onPress={() => setViewServings(null)}>
                <Text style={styles.hint}>元の{baseServings}人分から換算しています</Text>
                <Text style={styles.link}>元に戻す</Text>
              </Pressable>
            ) : null}
            {recipe.ingredients.map((item, index) => (
              <View key={item.id ?? index} style={styles.ingredientRow}>
                <Text style={styles.ingredientName}>{item.name}</Text>
                <Text style={styles.ingredientAmount}>
                  {formatIngredientAmount({ ...item, amount: scaleIngredientAmount(item.amount, servingRatio) ?? null }) || "適量"}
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
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{index + 1}</Text>
                </View>
                <View style={styles.stepBody}>
                  {step.image_url ? <Image style={styles.stepImage} source={{ uri: step.image_url }} /> : null}
                  <Text style={styles.stepText}>{step.body}</Text>
                </View>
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
    padding: 24,
    backgroundColor: colors.surface,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: 16,
    padding: 16,
    paddingBottom: 40,
  },
  errorText: {
    color: colors.error,
    textAlign: "center",
  },
  thumbnail: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 16,
  },
  thumbnailPlaceholder: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  title: {
    flex: 1,
    fontSize: 22,
    fontWeight: "700",
    color: colors.onSurface,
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
  },
  starCount: {
    fontSize: 13,
    color: colors.onSurface,
  },
  ownerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ownerName: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
  },
  meta: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerLow,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    color: colors.mutedForest,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.onSurface,
  },
  actionRow: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  actionButtonText: {
    fontSize: 13,
    color: colors.roastedBean,
  },
  iconButton: {
    width: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.roastedBean,
  },
  primaryButtonText: {
    fontWeight: "700",
    color: colors.linenCream,
  },
  section: {
    gap: 10,
  },
  sectionToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  formCard: {
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
  },
  link: {
    fontSize: 12,
    color: colors.dustyRose,
  },
  input: {
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    color: colors.onSurface,
  },
  multiline: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  listRowInfo: {
    flex: 1,
    gap: 4,
  },
  listRowTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.surfaceContainerHigh,
  },
  chipText: {
    fontSize: 13,
    color: colors.onSurface,
  },
  ingredientHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepperButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperText: {
    fontSize: 13,
    color: colors.onSurface,
  },
  servingNotice: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 8,
    borderRadius: 8,
    backgroundColor: colors.surfaceContainerLow,
  },
  ingredientRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHigh,
  },
  ingredientName: {
    fontSize: 14,
    color: colors.onSurface,
  },
  ingredientAmount: {
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  stepRow: {
    flexDirection: "row",
    gap: 10,
  },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.roastedBean,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.linenCream,
  },
  stepBody: {
    flex: 1,
    gap: 8,
  },
  stepImage: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 10,
  },
  stepText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.onSurface,
  },
});
