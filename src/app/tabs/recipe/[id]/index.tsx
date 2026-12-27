import { toast } from "sonner-native";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, hitSlopFor, iconSize, pressedStyles, textStyles, radii, spacing } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import {
  convertAmount,
  convertibleUnits,
  forkRecipe,
  formatCommitDate,
  formatIngredientAmount,
  formatRelativeTime,
  formatSetup,
  fetchRecipePage,
  parseQuantity,
  starOrUnstarRecipe,
  VARIANT_LABEL,
  type Ingredient,
} from "../../../../lib/api-recipe";
import { PULL_REQUEST_STATUS_LABEL } from "../../../../lib/api-pull-request";
import { errorReason } from "../../../../lib/api";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { StepNumber } from "../../../../components/recipe/StepNumber";
import { RecipeMemberSection } from "../../../../components/recipe/RecipeMemberSection";
import { ListRow } from "../../../../components/ui/ListRow";
import { RemoteImage } from "../../../../components/ui/RemoteImage";
import { Chip } from "../../../../components/ui/Chip";
import { ChipRow } from "../../../../components/ui/ChipRow";
import { RegisteredNameMark } from "../../../../components/form/RegisteredNameMark";
import { Badge } from "../../../../components/ui/Badge";
import { IconLabel } from "../../../../components/ui/IconLabel";
import { IconButton } from "../../../../components/ui/IconButton";
import { AccountButton } from "../../../../components/user/AccountButton";
import { Button } from "../../../../components/ui/Button";
import { Section } from "../../../../components/ui/Section";
import { EmptyState } from "../../../../components/ui/EmptyState";
import { Avatar } from "../../../../components/ui/Avatar";
import { Byline } from "../../../../components/ui/Byline";
import { ProposerByline } from "../../../../components/proposal/ProposerSummary";
import { ChoiceGroup } from "../../../../components/ui/ChoiceGroup";
import { RecipeSharePanel } from "../../../../components/recipe/RecipeSharePanel";
import { Sheet } from "../../../../components/ui/Sheet";
import { NutritionSummary } from "../../../../components/recipe/NutritionSummary";
import { ProposeForm } from "../../../../components/proposal/ProposeForm";
import { LoadingScreen } from "../../../../components/ui/LoadingScreen";
import { Card } from "../../../../components/ui/Card";

type RecipeTabKey = "recipe" | "history" | "proposals" | "arrangements";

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

export default function RecipeDetailScreen() {
  const { id: recipeId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { accessToken, account } = useAuth();

  const fetchShownRecipePage = useCallback(() => fetchRecipePage(recipeId, accessToken).then((apiResponse) => apiResponse.data), [recipeId, accessToken]);
  const { data: recipe, setData: setRecipe } = useFocusedRequest(fetchShownRecipePage, "レシピを読み込めませんでした。");

  const [selectedTab, setSelectedTab] = useState<RecipeTabKey>("recipe");
  const [isForking, setIsForking] = useState(false);
  const [isStarring, setIsStarring] = useState(false);
  const [shownPanel, setShownPanel] = useState<"share" | "members" | null>(null);
  const [shownUnits, setShownUnits] = useState<Record<string, string>>({});
  const [unitMenuKey, setUnitMenuKey] = useState<string | null>(null);

  async function createArrangement() {
    if (!accessToken || !recipe) {
      router.push("/login");
      return;
    }
    setIsForking(true);
    try {
      const forkResponse = await forkRecipe(recipe.id, accessToken);
      router.push({ pathname: "/tabs/post/write", params: { id: String(forkResponse.data.id) } });
    } catch (error) {
      toast.error("アレンジを作れませんでした。", { description: errorReason(error) });
    } finally {
      setIsForking(false);
    }
  }

  async function toggleStar() {
    if (!accessToken || !recipe) {
      router.push("/login");
      return;
    }
    setIsStarring(true);
    try {
      const starResponse = await starOrUnstarRecipe(recipe.id, !recipe.starred, accessToken);
      setRecipe((previousRecipe) => previousRecipe && { ...previousRecipe, ...starResponse.data });
    } catch (error) {
      toast.error("いいねできませんでした。", { description: errorReason(error) });
    } finally {
      setIsStarring(false);
    }
  }

  if (!recipe) {
    return (
      <LoadingScreen />
    );
  }

  const isOwner = recipe.permissions.admin;
  const canEdit = recipe.permissions.push;
  const isPrivate = recipe.visibility === "private";
  // Only members can open a private recipe, so pull there means a view-only member.
  const isMember = canEdit || (isPrivate && recipe.permissions.pull);
  const isVariant = recipe.variant !== "original";
  const { arrangements, other_setup_recipes: otherSetups, serving_variants: servingVariants, open_pull_requests_count: openProposalCount } = recipe;
  const openSheetPanel = (panelName: "share" | "members") => setShownPanel(panelName);
  const recipeTabs: { key: RecipeTabKey; label: string }[] = [
    { key: "recipe", label: "レシピ" },
    { key: "history", label: `歩み ${recipe.commits_count}` },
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
                <IconButton icon="group" label="メンバー" onPress={() => openSheetPanel("members")} />
              ) : null}
              <IconButton icon="ios-share" label="共有" onPress={() => openSheetPanel("share")} />
              <AccountButton />
            </View>
          ),
        }}
      />
      <KeyboardAwareScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bottomOffset={spacing.xxxl}>
        <RemoteImage uri={recipe.thumbnail} style={styles.thumbnail} />

        <View style={styles.headerBlock}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{recipe.title}</Text>
            <IconLabel
              icon={recipe.starred ? "favorite" : "favorite-border"}
              label={String(recipe.stars_count)}
              variant={recipe.starred ? "favorite" : "accent"}
              layout="stacked"
              onPress={toggleStar}
              disabled={isStarring}
              accessibilityLabel={recipe.starred ? "いいねを取り消す" : "いいね"}
            />
          </View>
          <Byline user={recipe.owner} onPress={() => router.push(`/tabs/user/${recipe.owner.username}`)}>
            {recipe.changes_count}回改良 ・ {formatRelativeTime(recipe.updated_at)}
          </Byline>
          {(isPrivate || isVariant) && (
            <ChipRow>
              {isPrivate && <Badge label="非公開" variant="outlined" />}
              {isVariant && <Badge label={VARIANT_LABEL[recipe.variant]} variant="soft" />}
            </ChipRow>
          )}
          {recipe.is_fork ? (
            recipe.parent ? (
              <ListRow onPress={() => router.push(`/tabs/recipe/${recipe.parent!.id}`)}>
                <Text style={styles.meta}>
                  {recipe.parent.owner.username}さんのレシピの{VARIANT_LABEL[recipe.variant]}
                </Text>
                <Text style={textStyles.itemTitle} numberOfLines={2}>
                  {recipe.parent.title}
                </Text>
              </ListRow>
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
          <Button label="アレンジして作る" icon="fork-right" onPress={createArrangement} isLoading={isForking} />
        )}
        <ChoiceGroup variant="tabs" options={recipeTabs} selectedKey={selectedTab} onSelect={setSelectedTab} />

        {selectedTab === "recipe" ? (
          <>
            {recipe.servings || recipe.tools.length > 0 ? (
              <Card>
                <View style={styles.environmentRows}>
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
                            trailingIcon="chevron-right"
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
              </Card>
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
                            {isConvertible(ingredient) ? <RegisteredNameMark isRegistered={ingredient.food != null} /> : null}
                          </View>
                          {isConvertible(ingredient) ? (
                            <Pressable
                              style={({ pressed }) => [styles.amountButton, pressed && pressedStyles.dim]}
                              onPress={() => setUnitMenuKey(isUnitMenuOpen ? null : ingredientKey)}
                              hitSlop={hitSlopFor(iconSize.md)}
                              accessibilityRole="button"
                              accessibilityState={{ expanded: isUnitMenuOpen }}
                            >
                              <Text style={[styles.ingredientAmount, styles.amountInline, convertedAmount && styles.convertedAmount]}>{amountText}</Text>
                              <MaterialIcons name={isUnitMenuOpen ? "expand-less" : "expand-more"} size={iconSize.sm} color={colors.outline} />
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
                    <StepNumber number={index + 1} />
                    <View style={styles.stepBody}>
                      <Text style={styles.stepText}>{step.body}</Text>
                      <RemoteImage uri={step.image_url} style={styles.stepImage} />
                    </View>
                  </View>
                ))}
              </Section>
            ) : null}
            {recipe.ingredients.length > 0 ? (
              <Section title="塩分・糖質の目安">
                <NutritionSummary nutrition={recipe.nutrition} />
              </Section>
            ) : null}
          </>
        ) : null}

        {selectedTab === "history" ? (
          <Section
            title="変更履歴"
            count={recipe.commits_count}
            action={
              recipe.commits_count > recipe.recent_commits.length ? (
                <Button label="すべて見る" variant="text" onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits`)} />
              ) : null
            }
          >
            {recipe.recent_commits.map((commit) => (
              <ListRow
                key={commit.sha}
                leading={<View style={styles.timelineDot} />}
                onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits/${commit.sha}`)}
              >
                <Text style={textStyles.itemTitle} numberOfLines={2}>
                  {commit.message}
                </Text>
                <Text style={styles.meta} numberOfLines={2}>
                  {commit.author.username ?? "unknown"} ・ {formatCommitDate(commit.date)}
                </Text>
              </ListRow>
            ))}
          </Section>
        ) : null}

        {selectedTab === "proposals" ? (
          <View style={styles.history}>
            {isOwner && recipe.is_fork && recipe.parent && accessToken ? (
              <ProposeForm recipeId={recipe.id} parentRecipe={recipe.parent} accessToken={accessToken} />
            ) : null}

            <Section
              title={isOwner ? "届いた改良提案" : "改良提案"}
              count={recipe.pull_requests.length}
              action={openProposalCount > 0 ? <Text style={styles.hint}>返事待ち {openProposalCount}</Text> : null}
            >
              {recipe.pull_requests.length === 0 && <EmptyState icon="inbox">まだ提案はありません</EmptyState>}
              {recipe.pull_requests.map((pullRequest) => (
                <ListRow key={pullRequest.id} onPress={() => router.push(`/tabs/recipe/proposal/${pullRequest.id}`)}>
                  <Text style={textStyles.itemTitle} numberOfLines={2}>
                    {pullRequest.title}
                  </Text>
                  <ProposerByline proposer={pullRequest.proposer} />
                  <Text style={styles.meta} numberOfLines={2}>
                    {formatRelativeTime(pullRequest.created_at)} ・ {PULL_REQUEST_STATUS_LABEL[pullRequest.status]}
                  </Text>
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
            <Section title="このレシピからのアレンジ" count={arrangements.length}>
              {arrangements.length === 0 && <EmptyState icon="inbox">まだアレンジはありません</EmptyState>}
              {arrangements.map((node) => (
                <ListRow key={node.id} leading={<Avatar user={node.owner} />} onPress={() => router.push(`/tabs/recipe/${node.id}`)}>
                  <Text style={textStyles.itemTitle} numberOfLines={2}>
                    {node.title}
                  </Text>
                  <Text style={styles.meta} numberOfLines={2}>
                    {node.owner.username} ・ {VARIANT_LABEL[node.variant]} ・ いいね {node.stars_count}
                  </Text>
                </ListRow>
              ))}
            </Section>

            {otherSetups.length > 0 ? (
              <Section title="ほかの人数・環境で作る" count={otherSetups.length}>
                {otherSetups.map((node) => (
                  <ListRow
                    key={node.id}
                    leading={<MaterialIcons name="swap-horiz" size={iconSize.md} color={colors.mutedForest} />}
                    onPress={() => router.push(`/tabs/recipe/${node.id}`)}
                  >
                    <Text style={textStyles.itemTitle} numberOfLines={2}>
                      {formatSetup(node) || "指定なし"}
                    </Text>
                    <Text style={styles.meta} numberOfLines={2}>
                      {node.owner.username}さんの「{node.title}」
                    </Text>
                  </ListRow>
                ))}
              </Section>
            ) : null}
          </View>
        ) : null}
      </KeyboardAwareScrollView>

      <Sheet isVisible={shownPanel === "share"} title="共有" onClose={() => setShownPanel(null)}>
        <RecipeSharePanel recipe={recipe} />
      </Sheet>
      {accessToken ? (
        <Sheet isVisible={shownPanel === "members"} title="メンバー" onClose={() => setShownPanel(null)}>
          <RecipeMemberSection
            recipeId={recipe.id}
            accessToken={accessToken}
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
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.lg,
    padding: spacing.xl,
    paddingBottom: spacing.xxxxl,
  },
  thumbnail: {
    width: "100%",
    height: 200,
    borderRadius: radii.inner,
    borderCurve: "continuous",
  },

  history: {
    gap: spacing.xxl,
  },
  servingLinks: {
    flex: 1,
  },
  amountButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  amountInline: {
    flexGrow: 0,
    flexBasis: "auto",
  },
  convertedAmount: {
    color: colors.mutedForest,
  },
  headerBlock: {
    gap: spacing.sm,
  },
  title: {
    ...textStyles.title,
    flex: 1,
  },
  meta: textStyles.meta,
  description: textStyles.body,
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  envRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  envLabel: {
    ...textStyles.meta,
    width: 36,
  },
  envValue: {
    ...textStyles.body,
    flex: 1,
  },
  hint: textStyles.hint,
  ingredientTable: {
    maxWidth: 480,
  },
  ingredientItem: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHigh,
  },
  ingredientRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  ingredientNameCell: {
    flexBasis: "55%",
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  ingredientName: {
    ...textStyles.body,
    flexShrink: 1,
  },
  ingredientAmount: {
    ...textStyles.bodyStrong,
    flex: 1,
  },
  stepRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  stepBody: {
    flex: 1,
    gap: spacing.sm,
  },
  stepText: textStyles.body,
  stepImage: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: radii.inner,
    borderCurve: "continuous",
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.mutedForest,
  },
  environmentRows: {
    gap: spacing.sm,
  },
});
