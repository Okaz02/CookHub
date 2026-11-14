import { useCallback, useState, type ComponentProps } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import {
  convertAmount,
  convertibleUnits,
  deleteRecipe,
  forkRecipe,
  formatCommitDate,
  formatIngredientAmount,
  formatRelativeTime,
  formatSetup,
  getRecipe,
  getRecipeCommits,
  getRecipeFamily,
  nextUnit,
  parseQuantity,
  setRecipeStar,
  VARIANT_LABEL,
  type Commit,
  type FamilyNode,
  type Ingredient,
} from "../../../../lib/api-recipe";
import { createPullRequest, listPullRequests, PULL_REQUEST_STATUS_LABEL, type PullRequest } from "../../../../lib/api-pull-request";
import { errorStatus } from "../../../../lib/api";
import { confirmAction } from "../../../../lib/confirm";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { RecipeBadges } from "../../../../components/RecipeBadges";
import { RecipeMembers } from "../../../../components/RecipeMembers";
import { Avatar } from "../../../../components/Avatar";
import { ProposerSummary } from "../../../../components/ProposerSummary";
import { SegmentedTabs } from "../../../../components/SegmentedTabs";
import { SharePanel } from "../../../../components/SharePanel";

type IconName = ComponentProps<typeof MaterialIcons>["name"];
type TabKey = "recipe" | "history" | "proposals" | "arrangements";

const HISTORY_PREVIEW = 5;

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

function convertible(item: Ingredient): boolean {
  return convertibleUnits(item.unit).length > 1 && parseQuantity(item.amount) !== null;
}

// The most liked version of each other serving size in the family.
function otherServings(nodes: FamilyNode[], current: { id: number; servings: number | null }): FamilyNode[] {
  const best = new Map<number, FamilyNode>();
  nodes.forEach((node) => {
    if (node.id === current.id || node.servings === null || node.servings === current.servings) return;
    const known = best.get(node.servings);
    if (!known || node.stars_count > known.stars_count) best.set(node.servings, node);
  });
  return [...best.values()].sort((a, b) => a.servings! - b.servings!);
}

function IconAction({ icon, label, onPress, active = false, disabled = false }: {
  icon: IconName;
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable style={styles.iconAction} onPress={onPress} disabled={disabled}>
      <MaterialIcons name={icon} size={20} color={active ? colors.error : colors.roastedBean} />
      <Text style={styles.iconActionLabel}>{label}</Text>
    </Pressable>
  );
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
        getRecipeFamily(recipeId, token).then((res) => res.data.nodes).catch((): FamilyNode[] => []),
        listPullRequests(recipeId, token).then((res) => res.data).catch((): PullRequest[] => []),
        getRecipeCommits(recipeId, token).then((res) => res.data).catch((): Commit[] => []),
      ]).then(([recipe, familyNodes, pullRequests, commits]) => ({ recipe, familyNodes, pullRequests, commits })),
    [recipeId, token]
  );
  const { data, error, isLoading, setData } = useFocusedRequest(fetchDetail);
  const recipe = data?.recipe ?? null;

  const [tab, setTab] = useState<TabKey>("recipe");
  const [actionMessage, setActionMessage] = useState("");
  const [isForking, setIsForking] = useState(false);
  const [isStarring, setIsStarring] = useState(false);
  const [panel, setPanel] = useState<"share" | "members" | null>(null);
  const [shownUnits, setShownUnits] = useState<Record<string, string>>({});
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

  if (error || !recipe || !data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{loadErrorMessage(error)}</Text>
      </View>
    );
  }

  const isOwner = recipe.permissions.admin;
  const canEdit = recipe.permissions.push;
  // Only members can open a private recipe, so pull there means a view-only member.
  const isMember = canEdit || (recipe.visibility === "private" && recipe.permissions.pull);
  const arrangements = data.familyNodes.filter((node) => node.tree_parent_id === recipe.id);
  const currentSetup = formatSetup(recipe);
  const otherSetups = data.familyNodes.filter(
    (node) => node.id !== recipe.id && node.tree_parent_id !== recipe.id && formatSetup(node) !== currentSetup
  );
  const servingVariants = otherServings(data.familyNodes, recipe);
  const openCount = data.pullRequests.filter((pullRequest) => pullRequest.status === "open").length;
  const hasConvertible = recipe.ingredients.some(convertible);
  const togglePanel = (next: "share" | "members") => setPanel((current) => (current === next ? null : next));
  const tabs: { key: TabKey; label: string }[] = [
    { key: "recipe", label: "レシピ" },
    { key: "history", label: `歩み ${data.commits.length}` },
    { key: "proposals", label: openCount > 0 ? `提案 ${openCount}` : "提案" },
    { key: "arrangements", label: `アレンジ ${arrangements.length + otherSetups.length}` },
  ];

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: recipe.title }} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {recipe.thumbnail ? <Image style={styles.thumbnail} source={{ uri: recipe.thumbnail }} /> : null}

        <View style={styles.headerBlock}>
          <Text style={styles.title}>{recipe.title}</Text>
          <Pressable style={styles.ownerRow} onPress={() => router.push(`/tabs/user/${recipe.owner.username}`)}>
            <Avatar user={recipe.owner} size={24} />
            <Text style={styles.ownerName}>{recipe.owner.username}</Text>
            <Text style={styles.meta}>
              ・ {recipe.changes_count}回改良 ・ {formatRelativeTime(recipe.updated_at)}
            </Text>
          </Pressable>
          <RecipeBadges recipe={recipe} />
          {recipe.is_fork ? (
            <Pressable disabled={!recipe.parent} onPress={() => recipe.parent && router.push(`/tabs/recipe/${recipe.parent.id}`)}>
              <Text style={styles.parentLink}>
                {recipe.parent
                  ? `${recipe.parent.owner.username}さんの「${recipe.parent.title}」の${VARIANT_LABEL[recipe.variant]}`
                  : "元のレシピは非公開か削除されています"}
              </Text>
            </Pressable>
          ) : null}
          {recipe.description ? <Text style={styles.description}>{recipe.description}</Text> : null}
        </View>

        <View style={styles.actionBar}>
          <IconAction
            icon={recipe.starred ? "favorite" : "favorite-border"}
            label={String(recipe.stars_count)}
            onPress={handleToggleStar}
            active={recipe.starred}
            disabled={isStarring}
          />
          {canEdit ? (
            <IconAction
              icon="edit"
              label="編集"
              onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: String(recipe.id) } })}
            />
          ) : (
            <IconAction icon="fork-right" label={isForking ? "作成中" : "アレンジ"} onPress={handleFork} disabled={isForking} />
          )}
          <IconAction icon="account-tree" label="家系図" onPress={() => router.push(`/tabs/recipe/${recipe.id}/family`)} />
          <IconAction icon="ios-share" label="共有" onPress={() => togglePanel("share")} />
          {isMember ? <IconAction icon="group" label="メンバー" onPress={() => togglePanel("members")} /> : null}
          {isOwner ? <IconAction icon="delete-outline" label="削除" onPress={handleDelete} /> : null}
        </View>
        {actionMessage ? <Text style={styles.errorText}>{actionMessage}</Text> : null}
        {panel === "share" ? <SharePanel recipe={recipe} onClose={() => setPanel(null)} /> : null}
        {panel === "members" && token ? (
          <View style={styles.panel}>
            <RecipeMembers
              recipeId={recipe.id}
              token={token}
              visibility={recipe.visibility}
              currentUserId={account?.user_id ?? null}
              isOwner={isOwner}
              onLeft={() => router.replace("/tabs/post")}
            />
          </View>
        ) : null}

        <SegmentedTabs tabs={tabs} value={tab} onChange={setTab} />

        {tab === "recipe" ? (
          <>
            {recipe.servings || recipe.heat_sources.length > 0 || recipe.tools.length > 0 ? (
              <View style={styles.environment}>
                {recipe.servings ? (
                  <View style={styles.envRow}>
                    <Text style={styles.envLabel}>人数</Text>
                    <Text style={styles.envValue}>{recipe.servings}人分</Text>
                  </View>
                ) : null}
                {servingVariants.length > 0 ? (
                  <View style={styles.envRow}>
                    <Text style={styles.envLabel}>ほか</Text>
                    <View style={styles.servingLinks}>
                      {servingVariants.map((node) => (
                        <Pressable key={node.id} style={styles.servingLink} onPress={() => router.push(`/tabs/recipe/${node.id}`)}>
                          <Text style={styles.servingLinkText}>{node.servings}人分</Text>
                          <MaterialIcons name="chevron-right" size={14} color={colors.roastedBean} />
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}
                {recipe.heat_sources.length > 0 ? (
                  <View style={styles.envRow}>
                    <Text style={styles.envLabel}>熱源</Text>
                    <Text style={styles.envValue}>{recipe.heat_sources.join("・")}</Text>
                  </View>
                ) : null}
                {recipe.tools.length > 0 ? (
                  <View style={styles.envRow}>
                    <Text style={styles.envLabel}>器具</Text>
                    <Text style={styles.envValue}>{recipe.tools.join("・")}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {recipe.ingredients.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>材料</Text>
                  {Object.keys(shownUnits).length > 0 ? (
                    <Pressable onPress={() => setShownUnits({})}>
                      <Text style={styles.link}>元の単位に戻す</Text>
                    </Pressable>
                  ) : hasConvertible ? (
                    <Text style={styles.hint}>分量をタップで単位を切り替え</Text>
                  ) : null}
                </View>
                <View style={styles.ingredientTable}>
                  {recipe.ingredients.map((item, index) => {
                    const key = item.id ?? String(index);
                    const unit = shownUnits[key] ?? item.unit;
                    const amount =
                      unit && unit !== item.unit
                        ? formatIngredientAmount({ amount: convertAmount(item.amount, item.unit!, unit), unit })
                        : formatIngredientAmount(item);
                    return (
                      <View key={key} style={styles.ingredientRow}>
                        <Text style={styles.ingredientName}>{item.name}</Text>
                        {convertible(item) ? (
                          <Pressable
                            style={styles.amountButton}
                            onPress={() => setShownUnits((prev) => ({ ...prev, [key]: nextUnit(item.unit!, unit!) }))}
                          >
                            <Text style={[styles.ingredientAmount, styles.amountInline, unit !== item.unit && styles.convertedAmount]}>{amount}</Text>
                            <MaterialIcons name="swap-horiz" size={14} color={colors.outline} />
                          </Pressable>
                        ) : (
                          <Text style={styles.ingredientAmount}>{amount || "適量"}</Text>
                        )}
                      </View>
                    );
                  })}
                </View>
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
                      <Text style={styles.stepText}>{step.body}</Text>
                      {step.image_url ? <Image style={styles.stepImage} source={{ uri: step.image_url }} /> : null}
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        ) : null}

        {tab === "history" ? (
          <View style={styles.history}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>変更履歴</Text>
              {data.commits.slice(0, HISTORY_PREVIEW).map((commit) => (
                <Pressable
                  key={commit.sha}
                  style={styles.listRow}
                  onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits/${commit.sha}`)}
                >
                  <View style={styles.timelineDot} />
                  <View style={styles.listRowInfo}>
                    <Text style={styles.listRowTitle}>{commit.message}</Text>
                    <Text style={styles.meta}>
                      {commit.author.username ?? "unknown"} ・ {formatCommitDate(commit.date)}
                    </Text>
                  </View>
                  <MaterialIcons name="chevron-right" size={20} color={colors.outline} />
                </Pressable>
              ))}
              {data.commits.length > HISTORY_PREVIEW ? (
                <Pressable onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits`)}>
                  <Text style={styles.link}>すべての変更履歴を見る（{data.commits.length}件）</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        {tab === "proposals" ? (
          <View style={styles.history}>
            {isOwner && recipe.is_fork && recipe.parent ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>元のレシピに改良を提案する</Text>
                <Text style={styles.hint}>
                  このアレンジで変えたところを{recipe.parent.owner.username}さんに提案します。取り込まれると元のレシピに反映されます。
                </Text>
                <TextInput style={styles.input} value={proposeTitle} onChangeText={setProposeTitle} placeholder="何を変えましたか？" />
                <TextInput
                  style={[styles.input, styles.multiline]}
                  value={proposeContent}
                  onChangeText={setProposeContent}
                  placeholder="なぜ変えましたか？（任意）"
                  multiline
                />
                <Pressable style={styles.smallButton} onPress={handlePropose} disabled={isProposing}>
                  {isProposing ? (
                    <ActivityIndicator size="small" color={colors.linenCream} />
                  ) : (
                    <Text style={styles.smallButtonText}>提案を送る</Text>
                  )}
                </Pressable>
                {proposeResult ? <Text style={styles.hint}>{proposeResult}</Text> : null}
              </View>
            ) : null}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                {isOwner ? "届いた改良提案" : "改良提案"}
                {openCount > 0 ? `（返事待ち ${openCount}）` : ""}
              </Text>
              {data.pullRequests.map((pullRequest) => (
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
              {data.pullRequests.length === 0 ? <Text style={styles.hint}>まだ提案はありません。</Text> : null}
            </View>
          </View>
        ) : null}

        {tab === "arrangements" ? (
          <View style={styles.history}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>このレシピからのアレンジ（{arrangements.length}）</Text>
              {arrangements.map((node) => (
                <Pressable key={node.id} style={styles.listRow} onPress={() => router.push(`/tabs/recipe/${node.id}`)}>
                  <Avatar user={node.owner} size={28} />
                  <View style={styles.listRowInfo}>
                    <Text style={styles.listRowTitle}>{node.title}</Text>
                    <Text style={styles.meta}>
                      {node.owner.username} ・ {VARIANT_LABEL[node.variant]} ・ ♥ {node.stars_count}
                    </Text>
                  </View>
                  <MaterialIcons name="chevron-right" size={20} color={colors.outline} />
                </Pressable>
              ))}
              {arrangements.length === 0 ? <Text style={styles.hint}>まだアレンジはありません。</Text> : null}
            </View>

            {otherSetups.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>ほかの人数・環境で作る</Text>
                {otherSetups.map((node) => (
                  <Pressable key={node.id} style={styles.listRow} onPress={() => router.push(`/tabs/recipe/${node.id}`)}>
                    <MaterialIcons name="swap-horiz" size={18} color={colors.mutedForest} />
                    <View style={styles.listRowInfo}>
                      <Text style={styles.listRowTitle}>{formatSetup(node) || "指定なし"}</Text>
                      <Text style={styles.meta}>
                        {node.title}（{node.owner.username}）
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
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
    height: 200,
    borderRadius: 16,
  },
  panel: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.surfaceContainerLow,
  },
  history: {
    gap: 28,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  servingLinks: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  servingLink: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 10,
    paddingRight: 4,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  servingLinkText: {
    fontSize: 13,
    color: colors.roastedBean,
  },
  amountButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  amountInline: {
    flexGrow: 0,
    flexBasis: "auto",
  },
  convertedAmount: {
    color: colors.mutedForest,
  },
  headerBlock: {
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.onSurface,
  },
  ownerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ownerName: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  meta: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  parentLink: {
    fontSize: 12,
    color: colors.mutedForest,
    textDecorationLine: "underline",
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.onSurface,
  },
  actionBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 4,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.surfaceContainerHigh,
  },
  iconAction: {
    alignItems: "center",
    gap: 2,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  iconActionLabel: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
  },
  environment: {
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  envRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  envLabel: {
    width: 36,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  envValue: {
    flex: 1,
    fontSize: 14,
    color: colors.onSurface,
  },
  link: {
    fontSize: 12,
    color: colors.dustyRose,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  subTitle: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "700",
    color: colors.onSurfaceVariant,
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
  },
  ingredientTable: {
    maxWidth: 480,
  },
  ingredientRow: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHigh,
  },
  ingredientName: {
    flexBasis: "55%",
    flexShrink: 1,
    fontSize: 15,
    color: colors.onSurface,
  },
  ingredientAmount: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: colors.onSurface,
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
  stepText: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.onSurface,
  },
  stepImage: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 10,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.mutedForest,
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
    gap: 3,
  },
  listRowTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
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
  smallButton: {
    alignSelf: "flex-start",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.roastedBean,
  },
  smallButtonText: {
    fontWeight: "700",
    color: colors.linenCream,
  },
});
