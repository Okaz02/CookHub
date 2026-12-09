import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import {
  convertAmount,
  convertibleUnits,
  forkRecipe,
  formatCommitDate,
  formatIngredientAmount,
  formatRelativeTime,
  formatSetup,
  fetchRecipeDetail,
  fetchRecipeCommits,
  fetchRecipeFamilyTree,
  parseQuantity,
  starOrUnstarRecipe,
  VARIANT_LABEL,
  type Commit,
  type FamilyNode,
  type Ingredient,
  type RecipeId,
} from "../../../../lib/api-recipe";
import { listPullRequests, PULL_REQUEST_STATUS_LABEL, type PullRequest } from "../../../../lib/api-pull-request";
import { apiErrorMessage, type ErrorMessagesByHttpStatus } from "../../../../lib/api";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { LinkedRecipe } from "../../../../components/recipe/LinkedRecipe";
import { RecipeBadges } from "../../../../components/recipe/RecipeBadges";
import { RecipeMembers } from "../../../../components/recipe/RecipeMembers";
import { ListRow } from "../../../../components/ui/ListRow";
import { RemoteImage } from "../../../../components/ui/RemoteImage";
import { Chip, ChipRow } from "../../../../components/ui/Chip";
import { OriginMark } from "../../../../components/form/IngredientInput";
import { IconLabel } from "../../../../components/ui/IconLabel";
import { IconButton } from "../../../../components/ui/IconButton";
import { AccountButton } from "../../../../components/user/AccountButton";
import { Button } from "../../../../components/ui/Button";
import { Section } from "../../../../components/ui/Section";
import { Avatar } from "../../../../components/ui/Avatar";
import { ProposerSummary } from "../../../../components/proposal/ProposerSummary";
import { ChoiceGroup } from "../../../../components/ui/ChoiceGroup";
import { SharePanel } from "../../../../components/recipe/SharePanel";
import { Sheet } from "../../../../components/ui/Sheet";
import { NutritionSummary } from "../../../../components/recipe/NutritionSummary";
import { ProposeForm } from "../../../../components/proposal/ProposeForm";
import { LoadingOrErrorScreen } from "../../../../components/ui/LoadingOrErrorScreen";

type RecipeTabKey = "recipe" | "history" | "proposals" | "arrangements";

const HISTORY_PREVIEW_COUNT = 5;

const LOAD_RECIPE_ERRORS: ErrorMessagesByHttpStatus = {
  403: "このレシピは非公開です。",
  404: "レシピが見つかりませんでした。",
  default: "レシピの取得に失敗しました。",
};

function ingredientWeights(ingredient: Ingredient) {
  return { gramsPerMl: ingredient.grams_per_ml ?? null, gramsPerPiece: ingredient.grams_per_piece ?? null };
}

// Where a conversion's weight comes from, shown under the unit choices.
function conversionBasisNote(ingredient: Ingredient): string {
  const foodLabel = ingredient.food ? `食品成分表の「${ingredient.food.name}」` : "この材料";
  const weightFacts = [
    ingredient.grams_per_ml ? `大さじ1 = ${Math.round(ingredient.grams_per_ml * 15 * 10) / 10}g` : null,
    ingredient.grams_per_piece && ingredient.unit ? `1${ingredient.unit} = ${ingredient.grams_per_piece}g` : null,
  ].filter(Boolean);
  if (weightFacts.length === 0) return "重さの分からない材料なので、gとの換算はしません。";
  return `${foodLabel}として ${weightFacts.join("、")} で換算します。`;
}

function isConvertible(ingredient: Ingredient): boolean {
  return convertibleUnits(ingredient.unit, ingredientWeights(ingredient)).length > 1 && parseQuantity(ingredient.amount) !== null;
}

// The most liked version of each other serving size in the family.
function mostLikedOtherServings(nodes: FamilyNode[], currentRecipe: { id: RecipeId; servings: number | null }): FamilyNode[] {
  const bestByServings = new Map<number, FamilyNode>();
  nodes.forEach((node) => {
    if (node.id === currentRecipe.id || node.servings === null || node.servings === currentRecipe.servings) return;
    const bestSoFar = bestByServings.get(node.servings);
    if (!bestSoFar || node.stars_count > bestSoFar.stars_count) bestByServings.set(node.servings, node);
  });
  return [...bestByServings.values()].sort((nodeA, nodeB) => nodeA.servings! - nodeB.servings!);
}

export default function RecipeDetailScreen() {
  const { id: recipeId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { token, account } = useAuth();

  const fetchRecipePage = useCallback(
    () =>
      Promise.all([
        fetchRecipeDetail(recipeId, token).then((apiResponse) => apiResponse.data),
        fetchRecipeFamilyTree(recipeId, token).then((apiResponse) => apiResponse.data.nodes).catch((): FamilyNode[] => []),
        listPullRequests(recipeId, token).then((apiResponse) => apiResponse.data).catch((): PullRequest[] => []),
        fetchRecipeCommits(recipeId, token).then((apiResponse) => apiResponse.data).catch((): Commit[] => []),
      ]).then(([recipe, familyNodes, pullRequests, commits]) => ({ recipe, familyNodes, pullRequests, commits })),
    [recipeId, token]
  );
  const { data: recipePage, error: loadError, isLoading, setData: setRecipePage } = useFocusedRequest(fetchRecipePage);
  const recipe = recipePage?.recipe ?? null;

  const [selectedTab, setSelectedTab] = useState<RecipeTabKey>("recipe");
  const [actionMessage, setActionMessage] = useState("");
  const [isForking, setIsForking] = useState(false);
  const [isStarring, setIsStarring] = useState(false);
  const [shownPanel, setShownPanel] = useState<"share" | "members" | null>(null);
  const [shownUnits, setShownUnits] = useState<Record<string, string>>({});
  const [unitMenuKey, setUnitMenuKey] = useState<string | null>(null);

  async function handleFork() {
    if (!token || !recipe) {
      router.push("/login");
      return;
    }
    setIsForking(true);
    setActionMessage("");
    try {
      const forkResponse = await forkRecipe(recipe.id, token);
      router.push({ pathname: "/tabs/post/write", params: { id: String(forkResponse.data.id) } });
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
      const starResponse = await starOrUnstarRecipe(recipe.id, !recipe.starred, token);
      setRecipePage((previousPage) => previousPage && { ...previousPage, recipe: { ...previousPage.recipe, ...starResponse.data } });
    } catch {
      setActionMessage("いいねに失敗しました。");
    } finally {
      setIsStarring(false);
    }
  }

  if (isLoading && !recipe) {
    return (
      <LoadingOrErrorScreen />
    );
  }

  if (loadError || !recipe || !recipePage) {
    return (
      <LoadingOrErrorScreen errorMessage={apiErrorMessage(loadError, LOAD_RECIPE_ERRORS)} />
    );
  }

  const isOwner = recipe.permissions.admin;
  const canEdit = recipe.permissions.push;
  // Only members can open a private recipe, so pull there means a view-only member.
  const isMember = canEdit || (recipe.visibility === "private" && recipe.permissions.pull);
  const arrangements = recipePage.familyNodes.filter((node) => node.tree_parent_id === recipe.id);
  const currentSetup = formatSetup(recipe);
  const otherSetups = recipePage.familyNodes.filter(
    (node) => node.id !== recipe.id && node.tree_parent_id !== recipe.id && formatSetup(node) !== currentSetup
  );
  const servingVariants = mostLikedOtherServings(recipePage.familyNodes, recipe);
  const openProposalCount = recipePage.pullRequests.filter((pullRequest) => pullRequest.status === "open").length;
  const openSheetPanel = (panelName: "share" | "members") => setShownPanel(panelName);
  const recipeTabs: { key: RecipeTabKey; label: string }[] = [
    { key: "recipe", label: "レシピ" },
    { key: "history", label: `歩み ${recipePage.commits.length}` },
    { key: "proposals", label: openProposalCount > 0 ? `提案 ${openProposalCount}` : "提案" },
    { key: "arrangements", label: `アレンジ ${arrangements.length + otherSetups.length}` },
  ];

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: recipe.title,
          headerRight: () => (
            <View style={styles.headerActions}>
              {isMember ? (
                <IconButton icon="group" label="メンバー" variant="plain" color={colors.roastedBean} onPress={() => openSheetPanel("members")} />
              ) : null}
              <IconButton icon="ios-share" label="共有" variant="plain" color={colors.roastedBean} onPress={() => openSheetPanel("share")} />
              <AccountButton />
            </View>
          ),
        }}
      />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <RemoteImage uri={recipe.thumbnail} style={styles.thumbnail} />

        <View style={styles.headerBlock}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{recipe.title}</Text>
            <IconLabel
              icon={recipe.starred ? "favorite" : "favorite-border"}
              label={String(recipe.stars_count)}
              iconSize={20}
              iconColor={recipe.starred ? colors.error : colors.roastedBean}
              labelStyle={styles.starCount}
              isStacked
              onPress={handleToggleStar}
              disabled={isStarring}
              accessibilityLabel={recipe.starred ? "いいねを取り消す" : "いいね"}
            />
          </View>
          <Pressable style={styles.ownerRow} onPress={() => router.push(`/tabs/user/${recipe.owner.username}`)}>
            <Avatar user={recipe.owner} size={24} />
            <Text style={styles.ownerName}>{recipe.owner.username}</Text>
            <Text style={styles.meta}>
              ・ {recipe.changes_count}回改良 ・ {formatRelativeTime(recipe.updated_at)}
            </Text>
          </Pressable>
          <RecipeBadges recipe={recipe} />
          {recipe.is_fork ? (
            recipe.parent ? (
              <LinkedRecipe
                label={`${recipe.parent.owner.username}さんのレシピの${VARIANT_LABEL[recipe.variant]}`}
                title={recipe.parent.title}
                onPress={() => router.push(`/tabs/recipe/${recipe.parent!.id}`)}
              />
            ) : (
              <Text style={styles.meta}>元のレシピは非公開か削除されています</Text>
            )
          ) : null}
          {recipe.description ? <Text style={styles.description}>{recipe.description}</Text> : null}
        </View>

        {canEdit ? (
          <Button
            label="編集する"
            icon="edit"
            onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: String(recipe.id) } })}
          />
        ) : (
          <Button label="アレンジして作る" icon="fork-right" onPress={handleFork} isLoading={isForking} />
        )}
        {actionMessage ? <Text style={styles.errorText}>{actionMessage}</Text> : null}
        <ChoiceGroup appearance="tabs" options={recipeTabs} selectedKey={selectedTab} onSelect={setSelectedTab} />

        {selectedTab === "recipe" ? (
          <>
            {recipe.servings || recipe.tools.length > 0 ? (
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
                    <ChipRow style={styles.servingLinks}>
                      {servingVariants.map((node) => (
                        <Chip
                          key={node.id}
                          label={`${node.servings}人分`}
                          icon="chevron-right"
                          iconAtEnd
                          onPress={() => router.push(`/tabs/recipe/${node.id}`)}
                        />
                      ))}
                    </ChipRow>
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
              <Section title="材料">
                <View style={styles.ingredientTable}>
                  {recipe.ingredients.map((ingredient, index) => {
                    const ingredientKey = ingredient.id ?? String(index);
                    const shownUnit = shownUnits[ingredientKey] ?? ingredient.unit;
                    const convertedAmount = shownUnit && shownUnit !== ingredient.unit ? convertAmount(ingredient.amount, ingredient.unit!, shownUnit, ingredientWeights(ingredient)) : null;
                    const amountText = convertedAmount ? formatIngredientAmount({ amount: convertedAmount, unit: shownUnit }) : formatIngredientAmount(ingredient);
                    const isUnitMenuOpen = unitMenuKey === ingredientKey;
                    return (
                      <View key={ingredientKey} style={styles.ingredientItem}>
                        <View style={styles.ingredientRow}>
                          <View style={styles.ingredientNameCell}>
                            <Text style={styles.ingredientName}>{ingredient.name}</Text>
                            {isConvertible(ingredient) ? <OriginMark isRegistered={ingredient.food != null} /> : null}
                          </View>
                          {isConvertible(ingredient) ? (
                            <Pressable style={styles.amountButton} onPress={() => setUnitMenuKey(isUnitMenuOpen ? null : ingredientKey)}>
                              <Text style={[styles.ingredientAmount, styles.amountInline, convertedAmount && styles.convertedAmount]}>{amountText}</Text>
                              <MaterialIcons name={isUnitMenuOpen ? "expand-less" : "expand-more"} size={16} color={colors.outline} />
                            </Pressable>
                          ) : (
                            <Text style={styles.ingredientAmount}>{amountText || "適量"}</Text>
                          )}
                        </View>
                        {isUnitMenuOpen ? (
                          <ChipRow>
                            {convertibleUnits(ingredient.unit, ingredientWeights(ingredient)).map((unitChoice) => (
                              <Chip
                                key={unitChoice}
                                label={unitChoice}
                                isSelected={unitChoice === shownUnit}
                                onPress={() => {
                                  setShownUnits((previousShownUnits) => ({ ...previousShownUnits, [ingredientKey]: unitChoice }));
                                  setUnitMenuKey(null);
                                }}
                              />
                            ))}
                          </ChipRow>
                        ) : null}
                        {isUnitMenuOpen ? <Text style={styles.hint}>{conversionBasisNote(ingredient)}</Text> : null}
                      </View>
                    );
                  })}
                </View>
              </Section>
            ) : null}

            {recipe.steps.length > 0 ? (
              <Section title="作り方">
                {recipe.steps.map((step, index) => (
                  <View key={step.id ?? index} style={styles.stepRow}>
                    <View style={styles.stepNumber}>
                      <Text style={styles.stepNumberText}>{index + 1}</Text>
                    </View>
                    <View style={styles.stepBody}>
                      <Text style={styles.stepText}>{step.body}</Text>
                      <RemoteImage uri={step.image_url} style={styles.stepImage} />
                    </View>
                  </View>
                ))}
              </Section>
            ) : null}
            {recipe.ingredients.length > 0 ? (
              <View style={styles.nutrition}>
                <Text style={styles.nutritionTitle}>塩分・糖質の目安</Text>
                <NutritionSummary nutrition={recipe.nutrition} />
              </View>
            ) : null}
          </>
        ) : null}

        {selectedTab === "history" ? (
          <Section
            title="変更履歴"
            count={recipePage.commits.length}
            action={
              recipePage.commits.length > HISTORY_PREVIEW_COUNT ? (
                <Button label="すべて見る" variant="text" onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits`)} />
              ) : null
            }
          >
            {recipePage.commits.slice(0, HISTORY_PREVIEW_COUNT).map((commit) => (
              <ListRow
                key={commit.sha}
                title={commit.message}
                leading={<View style={styles.timelineDot} />}
                meta={`${commit.author.username ?? "unknown"} ・ ${formatCommitDate(commit.date)}`}
                onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits/${commit.sha}`)}
              />
            ))}
          </Section>
        ) : null}

        {selectedTab === "proposals" ? (
          <View style={styles.history}>
            {isOwner && recipe.is_fork && recipe.parent && token ? (
              <ProposeForm recipeId={recipe.id} parentRecipe={recipe.parent} token={token} />
            ) : null}

            <Section
              title={isOwner ? "届いた改良提案" : "改良提案"}
              count={recipePage.pullRequests.length}
              action={openProposalCount > 0 ? <Text style={styles.hint}>返事待ち {openProposalCount}</Text> : null}
              emptyMessage="まだ提案はありません"
            >
              {recipePage.pullRequests.map((pullRequest) => (
                <ListRow
                  key={pullRequest.id}
                  title={pullRequest.title}
                  meta={`${formatRelativeTime(pullRequest.created_at)} ・ ${PULL_REQUEST_STATUS_LABEL[pullRequest.status]}`}
                  onPress={() => router.push(`/tabs/recipe/proposal/${pullRequest.id}`)}
                >
                  <ProposerSummary proposer={pullRequest.proposer} isCompact />
                </ListRow>
              ))}
            </Section>
          </View>
        ) : null}

        {selectedTab === "arrangements" ? (
          <View style={styles.history}>
            <Button
              label="家系図で見る"
              icon="account-tree"
              variant="secondary"
              onPress={() => router.push(`/tabs/recipe/${recipe.id}/family`)}
            />
            <Section title="このレシピからのアレンジ" count={arrangements.length} emptyMessage="まだアレンジはありません">
              {arrangements.map((node) => (
                <ListRow
                  key={node.id}
                  title={node.title}
                  leading={<Avatar user={node.owner} size={32} />}
                  meta={`${node.owner.username} ・ ${VARIANT_LABEL[node.variant]} ・ ♥ ${node.stars_count}`}
                  onPress={() => router.push(`/tabs/recipe/${node.id}`)}
                />
              ))}
            </Section>

            {otherSetups.length > 0 ? (
              <Section title="ほかの人数・環境で作る" count={otherSetups.length}>
                {otherSetups.map((node) => (
                  <ListRow
                    key={node.id}
                    title={formatSetup(node) || "指定なし"}
                    leading={<MaterialIcons name="swap-horiz" size={20} color={colors.mutedForest} />}
                    meta={`${node.owner.username}さんの「${node.title}」`}
                    onPress={() => router.push(`/tabs/recipe/${node.id}`)}
                  />
                ))}
              </Section>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <Sheet isVisible={shownPanel === "share"} title="共有" onClose={() => setShownPanel(null)}>
        <SharePanel recipe={recipe} />
      </Sheet>
      {token ? (
        <Sheet isVisible={shownPanel === "members"} title="メンバー" onClose={() => setShownPanel(null)}>
          <RecipeMembers
            recipeId={recipe.id}
            token={token}
            visibility={recipe.visibility}
            currentUserId={account?.user_id ?? null}
            isOwner={isOwner}
            onLeft={() => router.replace("/tabs/post")}
          />
        </Sheet>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  starCount: {
    fontSize: 10,
  },
  screen: {
    flex: 1,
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

  history: {
    gap: 28,
  },
  servingLinks: {
    flex: 1,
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
    flex: 1,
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
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.onSurface,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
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
  nutrition: {
    gap: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  nutritionTitle: {
    fontSize: 13,
    fontWeight: "600",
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
  ingredientItem: {
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHigh,
  },
  ingredientRow: {
    flexDirection: "row",
    gap: 12,
  },
  ingredientNameCell: {
    flexBasis: "55%",
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ingredientName: {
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
});
