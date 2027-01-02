import { toast } from "sonner-native";
import { useCallback, useRef, useState, type ReactElement, type ReactNode } from "react";
import { FormProvider } from "react-hook-form";
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, useWindowDimensions, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { BottomSheet, RNHostView } from "@expo/ui";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { colors, controlHeight, hitSlopFor, iconSize, pressedStyles, radii, spacing, textStyles } from "@/theme";
import { Text } from "@/components/ui/Text";
import { useAuth } from "@/context/AuthContext";
import { useNewNotificationCount } from "@/context/NewNotificationCountContext";
import {
  addCollaborator,
  convertAmount,
  convertibleUnits,
  deleteCookingReport,
  formatIngredientAmount,
  formatRecipeForSharing,
  formatRelativeTime,
  formatSetup,
  fetchCollaborators,
  fetchCookingReports,
  fetchRecipePage,
  removeCollaborator,
  sendCookingReport,
  setCollaboratorRole,
  starOrUnstarRecipe,
  VARIANT_LABEL,
  type CookingReportDraft,
  type Member,
} from "@/lib/api-recipe";
import { createPullRequest, PULL_REQUEST_STATUS_LABEL } from "@/lib/api-pull-request";
import { ApiError, errorReason, totalOf, type ListRange } from "@/lib/api";
import type { Collaborator, CollaboratorRole, CookingReport, RecipePage, RecipePageList, WeighedIngredient } from "@/lib/api-schema";
import { confirmAction } from "@/lib/confirm";
import { cookingReportSchema, MAX_COOKING_REPORT_LENGTH, MAX_NAME_LENGTH, MAX_TEXT_LENGTH, proposalSchema } from "@/lib/form-schemas";
import { useValidatedForm } from "@/hooks/useValidatedForm";
import { useCreateArrangement } from "@/hooks/useCreateArrangement";
import { useFocusedRequest } from "@/hooks/useFocusedRequest";
import { usePagedRequest, type NextPart } from "@/hooks/usePagedRequest";
import { MetaWithLikes } from "@/components/recipe/RecipeList";
import { StepNumber } from "@/components/recipe/StepNumber";
import { ListRow } from "@/components/ui/ListRow";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Chip } from "@/components/ui/Chip";
import { ChipRow } from "@/components/ui/ChipRow";
import { ImageField } from "@/components/form/ImageField";
import { RegisteredNameMark } from "@/components/form/RegisteredNameMark";
import { Badge } from "@/components/ui/Badge";
import { IconLabel } from "@/components/ui/IconLabel";
import { IconButton } from "@/components/ui/IconButton";
import { InfoButton } from "@/components/ui/InfoButton";
import { AccountButtons } from "@/components/user/AccountButtons";
import { MemberRow, MemberSearch } from "@/components/user/UserList";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { EmptyState, rowsOrEmptyState } from "@/components/ui/EmptyState";
import { Avatar } from "@/components/ui/Avatar";
import { Byline } from "@/components/ui/Byline";
import { ProposalRow } from "@/components/proposal/ProposerByline";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { TextField } from "@/components/ui/TextField";
import { NutritionSummary } from "@/components/recipe/NutritionSummary";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { Card } from "@/components/ui/Card";
import { Screen, type ListRef } from "@/components/ui/Screen";

type RecipeTabKey = "recipe" | "cookingReports" | "history" | "proposals" | "arrangements";

const EMPTY_COOKING_REPORT: CookingReportDraft = { body: "", image_url: null };

const labelWithCount = (label: string, count: number) => (count > 0 ? `${label} ${count}` : label);

function conversionBasisNote(ingredient: WeighedIngredient): string {
  const foodLabel = ingredient.food ? `食品成分表の「${ingredient.food.name}」` : "この材料";
  const weightFacts = [
    ingredient.grams_per_ml ? `大さじ1 = ${Math.round(ingredient.grams_per_ml * 15 * 10) / 10}g` : null,
    ingredient.grams_per_piece && ingredient.unit ? `1${ingredient.unit} = ${ingredient.grams_per_piece}g` : null,
  ].filter(Boolean);
  if (weightFacts.length === 0) {
    const isWrittenInGrams = convertibleUnits(ingredient).includes("g");
    return isWrittenInGrams ? "大さじ1の重さが分からない材料なので、大さじやカップには換算しません。" : "重さの分からない材料なので、gとの換算はしません。";
  }
  return `${foodLabel}として ${weightFacts.join("、")} で換算します。`;
}

// The router keeps this screen mounted when only the id changes; the key keeps an unsent proposal
// from moving on to the next recipe.
export default function RecipeDetailScreen() {
  const { id: recipeId, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  return <RecipeDetail key={recipeId} recipeId={recipeId} firstTab={tab === "arrangements" || tab === "cookingReports" ? tab : "recipe"} />;
}

function RecipeDetail({ recipeId, firstTab }: { recipeId: string; firstTab: RecipeTabKey }) {
  const router = useRouter();
  const accessToken = useAuth().accessToken!;
  const { refreshNewCount } = useNewNotificationCount();

  const fetchShownRecipePage = useCallback(
    (range: ListRange<RecipePageList>) => fetchRecipePage(recipeId, range, accessToken).finally(refreshNewCount),
    [recipeId, accessToken, refreshNewCount]
  );
  const { data: recipe, isLoading, reload, setData: setRecipe, nextPartOf } = usePagedRequest(fetchShownRecipePage, "レシピを読み込めませんでした。");

  const [selectedTab, setSelectedTab] = useState<RecipeTabKey>(firstTab);
  const [areReportsOpened, setAreReportsOpened] = useState(firstTab === "cookingReports");
  const { data: reportList, isLoading: areReportsLoading, reload: reloadReports, nextPartOf: nextPartOfReports } = useCookingReports(recipeId, areReportsOpened);
  const reportForm = useValidatedForm(cookingReportSchema, EMPTY_COOKING_REPORT);
  const { height: windowHeight } = useWindowDimensions();
  const listRef = useRef<ListRef>(null);
  const tabBarTop = useRef(0);
  const { createArrangement, arrangingRecipeId } = useCreateArrangement();
  const [shownPanel, setShownPanel] = useState<"share" | "members" | null>(null);
  const [shownUnits, setShownUnits] = useState<Record<string, string>>({});
  const [unitMenuKey, setUnitMenuKey] = useState<string | null>(null);

  function openTab(tab: RecipeTabKey) {
    setSelectedTab(tab);
    if (tab === "cookingReports") setAreReportsOpened(true);
  }

  function reloadReportsAndCount() {
    reloadReports();
    reload();
  }

  if (isLoading) return <LoadingScreen />;
  if (!recipe) return <EmptyState icon="error-outline">レシピを読み込めませんでした</EmptyState>;

  const isOwner = recipe.permissions.admin;
  const canEdit = recipe.permissions.push;
  const { parent: parentRecipe, other_setup_recipes: otherSetups, open_pull_requests_count: openProposalCount } = recipe;
  const arrangementCount = totalOf(recipe, "arrangements");
  const otherSetupCount = totalOf(recipe, "other_setup_recipes");
  const recipeTabs: { key: RecipeTabKey; label: string }[] = [
    { key: "recipe", label: "レシピ" },
    { key: "cookingReports", label: labelWithCount("作った報告", recipe.cooking_reports_count) },
    { key: "history", label: labelWithCount("変更履歴", recipe.commits_count) },
    { key: "proposals", label: labelWithCount("提案", openProposalCount) },
    { key: "arrangements", label: labelWithCount("アレンジ", arrangementCount + otherSetupCount) },
  ];

  let tabContent: ReactNode;
  let tabRows: ReactElement[] = [];
  let nextTabPart: NextPart | null = null;
  switch (selectedTab) {
    case "recipe":
      tabContent = (
        <>
          <RecipeSetup recipe={recipe} />

          {recipe.ingredients.length > 0 && (
            <Section title="材料">
              <View style={styles.ingredientTable}>
                {recipe.ingredients.map((ingredient) => (
                  <IngredientRow
                    key={ingredient.id}
                    ingredient={ingredient}
                    shownUnit={shownUnits[ingredient.id] ?? ingredient.unit}
                    isUnitMenuOpen={unitMenuKey === ingredient.id}
                    onToggleUnitMenu={() => setUnitMenuKey(unitMenuKey === ingredient.id ? null : ingredient.id)}
                    onChooseUnit={(chosenUnit) => {
                      setShownUnits((previousShownUnits) => ({ ...previousShownUnits, [ingredient.id]: chosenUnit }));
                      setUnitMenuKey(null);
                    }}
                  />
                ))}
              </View>
            </Section>
          )}

          {recipe.steps.length > 0 && (
            <Section title="作り方">
              {recipe.steps.map((step, index) => (
                <View key={step.id} style={styles.stepRow}>
                  <StepNumber number={index + 1} />
                  <View style={styles.stepBody}>
                    <Text preset="body">{step.body}</Text>
                    <RemoteImage uri={step.image_url} style={styles.stepImage} />
                  </View>
                </View>
              ))}
            </Section>
          )}

          {recipe.ingredients.length > 0 && <NutritionSummary title="塩分・糖質の目安" nutrition={recipe.nutrition} />}

          {!isOwner && (
            <Button
              label="作った報告をする"
              icon="photo-camera"
              variant="secondary"
              onPress={() => {
                openTab("cookingReports");
                listRef.current?.scrollToOffset({ offset: spacing.xl + tabBarTop.current, animated: false });
              }}
            />
          )}
        </>
      );
      break;
    case "cookingReports":
      tabContent = (
        <>
          {!isOwner && <CookingReportForm recipeId={recipe.id} reportForm={reportForm} onSent={reloadReportsAndCount} />}
          {/* Without this height the page gets short while it loads, and jumps back to its top. */}
          {areReportsLoading && (
            <View style={{ minHeight: windowHeight }}>
              <ActivityIndicator color={colors.roastedBean} />
            </View>
          )}
        </>
      );
      if (reportList) {
        tabRows = rowsOrEmptyState(
          reportList.rows.map((report) => <CookingReportCard key={report.id} recipeId={recipe.id} report={report} onDeleted={reloadReportsAndCount} />),
          "photo-camera",
          "まだ報告はありません"
        );
      }
      nextTabPart = nextPartOfReports("rows");
      break;
    case "history":
      tabRows = recipe.recent_commits.map((commit) => (
        <ListRow
          key={commit.sha}
          leading={<View style={styles.timelineDot} />}
          onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits/${commit.sha}`)}
        >
          <Text preset="itemTitle" numberOfLines={2}>
            {commit.message}
          </Text>
          <Text preset="meta" numberOfLines={2}>
            {commit.author.username} ・ {formatRelativeTime(commit.date)}
          </Text>
        </ListRow>
      ));
      if (recipe.commits_count > recipe.recent_commits.length) {
        tabRows.push(<Button key="all" label="すべて見る" variant="text" onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits`)} />);
      }
      break;
    case "proposals": {
      const canProposeToParent = isOwner && parentRecipe !== null;
      tabContent = canProposeToParent && (
        <ProposalToParent
          recipe={recipe}
          onSent={(sentProposal) => setRecipe((previousRecipe) => previousRecipe && { ...previousRecipe, pending_proposal: sentProposal })}
          onRefused={reload}
        />
      );
      tabRows = rowsOrEmptyState(
        recipe.pull_requests.map((pullRequest) => (
          <ProposalRow key={pullRequest.id} proposal={pullRequest} proposer={pullRequest.proposer}>
            {formatRelativeTime(pullRequest.created_at)} ・ {PULL_REQUEST_STATUS_LABEL[pullRequest.status]}
          </ProposalRow>
        )),
        "inbox",
        "まだ提案はありません"
      );
      if (canProposeToParent) tabRows.unshift(<Section key="received" title="届いた改良提案" />);
      nextTabPart = nextPartOf("pull_requests");
      break;
    }
    case "arrangements": {
      const nextArrangements = nextPartOf("arrangements");
      tabContent = (
        <Button
          label="家系図で見る"
          icon="account-tree"
          variant="secondary"
          onPress={() => router.push(`/tabs/recipe/${recipe.id}/family`)}
        />
      );
      tabRows = rowsOrEmptyState(
        recipe.arrangements.map((node) => (
          <ListRow key={node.id} leading={<Avatar user={node.owner} />} onPress={() => router.push(`/tabs/recipe/${node.id}`)}>
            <Text preset="itemTitle" numberOfLines={2}>
              {node.title}
            </Text>
            <MetaWithLikes likes={node.stars_count}>
              {node.variant === "port" ? `${node.owner.username} ・ ${VARIANT_LABEL.port}` : node.owner.username}
            </MetaWithLikes>
          </ListRow>
        )),
        "inbox",
        "まだアレンジはありません"
      );
      if (nextArrangements === null && otherSetups.length > 0) {
        tabRows.push(
          <Section key="otherSetups" title="ほかの人数・環境で作る" count={otherSetupCount} />,
          ...otherSetups.map((node) => (
            <ListRow
              key={node.id}
              leading={<MaterialIcons name="swap-horiz" size={iconSize.md} color={colors.mutedForest} />}
              onPress={() => router.push(`/tabs/recipe/${node.id}`)}
            >
              <Text preset="itemTitle" numberOfLines={2}>
                {formatSetup(node) || "指定なし"}
              </Text>
              <Text preset="meta" numberOfLines={2}>
                {node.owner.username}さんの「{node.title}」
              </Text>
            </ListRow>
          ))
        );
      }
      nextTabPart = nextArrangements ?? nextPartOf("other_setup_recipes");
      break;
    }
  }

  return (
    <>
      <Screen preset="list" listRef={listRef} rows={tabRows} nextPart={nextTabPart}>
        <Stack.Screen
          options={{
            headerRight: () => (
              <View style={styles.headerActions}>
                {recipe.permissions.member && <IconButton icon="group" label="メンバー" onPress={() => setShownPanel("members")} />}
                <IconButton icon="ios-share" label="共有" onPress={() => setShownPanel("share")} />
                <AccountButtons />
              </View>
            ),
          }}
        />
        <RemoteImage uri={recipe.thumbnail} style={styles.thumbnail} />
        <RecipeHeading recipe={recipe} onStarChange={(starChange) => setRecipe((previousRecipe) => previousRecipe && { ...previousRecipe, ...starChange })} />

        {canEdit ? (
          <Button
            label="編集する"
            icon="edit"
            onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: recipe.id } }, { withAnchor: true })}
          />
        ) : (
          <Button label="アレンジして作る" icon="fork-right" onPress={() => createArrangement(recipe.id)} isLoading={arrangingRecipeId !== null} />
        )}
        <View
          onLayout={({ nativeEvent }) => {
            tabBarTop.current = nativeEvent.layout.y;
          }}
        >
          <ChoiceGroup variant="tabs" options={recipeTabs} selectedKey={selectedTab} onSelect={openTab} />
        </View>

        {tabContent}
      </Screen>

      <Sheet
        isVisible={shownPanel === "share"}
        title="共有"
        info="投稿サイトの入力欄に合わせた形で書き出しました。コピーして貼り付けるか、共有メニューから送れます。写真はレシピの写真をそのまま使ってください。"
        onClose={() => setShownPanel(null)}
      >
        <SharePanel recipe={recipe} />
      </Sheet>
      <Sheet isVisible={shownPanel === "members"} title="メンバー" onClose={() => setShownPanel(null)}>
        <MembersPanel recipe={recipe} />
      </Sheet>
    </>
  );
}

type SheetProps = {
  isVisible: boolean;
  title: string;
  info?: string;
  onClose: () => void;
  children: ReactNode;
};

function Sheet({ isVisible, title, info, onClose, children }: SheetProps) {
  return (
    <BottomSheet isPresented={isVisible} onDismiss={onClose} snapPoints={["half", "full"]} contentPadding={0} containerColor={colors.surface}>
      <RNHostView>
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <View style={styles.textWithInfo}>
              <Text preset="heading">{title}</Text>
              {info && <InfoButton about={title}>{info}</InfoButton>}
            </View>
            <IconButton icon="close" label="閉じる" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
            {children}
          </ScrollView>
        </View>
      </RNHostView>
    </BottomSheet>
  );
}

type RecipeHeadingProps = {
  recipe: RecipePage;
  onStarChange: (starChange: Pick<RecipePage, "starred" | "stars_count">) => void;
};

function RecipeHeading({ recipe, onStarChange }: RecipeHeadingProps) {
  const router = useRouter();
  const accessToken = useAuth().accessToken!;
  const [isStarring, setIsStarring] = useState(false);
  const parentRecipe = recipe.parent;

  async function toggleStar() {
    setIsStarring(true);
    try {
      onStarChange(await starOrUnstarRecipe(recipe.id, !recipe.starred, accessToken));
    } catch (error) {
      toast.error("いいねできませんでした。", { description: errorReason(error) });
    } finally {
      setIsStarring(false);
    }
  }

  return (
    <View style={styles.headerBlock}>
      <View style={styles.titleRow}>
        <Text preset="title" style={styles.title}>{recipe.title}</Text>
        <Pressable
          style={({ hovered, pressed }) => [styles.starButton, (hovered || pressed) && pressedStyles.dim]}
          onPress={toggleStar}
          disabled={isStarring}
          hitSlop={hitSlopFor(controlHeight.md)}
          accessibilityRole="button"
          accessibilityLabel={recipe.starred ? "いいねを取り消す" : "いいね"}
          accessibilityState={{ disabled: isStarring }}
        >
          <IconLabel
            icon={recipe.starred ? "favorite" : "favorite-border"}
            label={String(recipe.stars_count)}
            variant={recipe.starred ? "favorite" : "accent"}
            layout="stacked"
          />
        </Pressable>
      </View>
      <View style={styles.textWithInfo}>
        <Byline
          user={recipe.owner}
          style={styles.byline}
          onPress={() => router.push({ pathname: "/tabs/user/[username]", params: { username: recipe.owner.username } })}
        >
          {formatRelativeTime(recipe.updated_at)}
        </Byline>
        {recipe.credits.length > 0 && (
          <InfoButton about="出典">
            {recipe.credits.map(({ text, url }) => (
              <Text key={text} preset="body" style={styles.credit} onPress={() => Linking.openURL(url)} accessibilityRole="link">
                {text}
              </Text>
            ))}
          </InfoButton>
        )}
      </View>
      {recipe.visibility === "private" && <Badge label="非公開" variant="outlined" />}
      {parentRecipe !== null && (
        <ListRow onPress={() => router.push(`/tabs/recipe/${parentRecipe.id}`)}>
          <Text preset="meta">
            {parentRecipe.owner.username}さんのレシピの{VARIANT_LABEL[recipe.variant]}
          </Text>
          <Text preset="itemTitle" numberOfLines={2}>
            {parentRecipe.title}
          </Text>
        </ListRow>
      )}
      {recipe.is_fork && parentRecipe === null && <Text preset="meta">元のレシピは非公開か削除されています</Text>}
      {recipe.description ? <Text preset="body">{recipe.description}</Text> : null}
    </View>
  );
}

function RecipeSetup({ recipe }: { recipe: RecipePage }) {
  const router = useRouter();
  if (recipe.servings === null && recipe.tools.length === 0) return null;

  return (
    <Card style={styles.environmentRows}>
      {recipe.servings !== null && (
        <View style={styles.envRow}>
          <Text preset="meta" style={styles.envLabel}>人数</Text>
          <Text preset="body" style={styles.envValue}>{recipe.servings}人分</Text>
        </View>
      )}
      {recipe.serving_variants.length > 0 && (
        <View style={styles.envRow}>
          <Text preset="meta" style={styles.envLabel}>ほか</Text>
          <View style={styles.envValue}>
            <ChipRow>
              {recipe.serving_variants.map((node) => (
                <Chip
                  key={node.id}
                  label={`${node.servings}人分`}
                  trailingIcon="chevron-right"
                  onPress={() => router.push(`/tabs/recipe/${node.id}`)}
                />
              ))}
            </ChipRow>
          </View>
        </View>
      )}
      {recipe.tools.length > 0 && (
        <View style={styles.envRow}>
          <Text preset="meta" style={styles.envLabel}>器具</Text>
          <Text preset="body" style={styles.envValue}>{recipe.tools.join("・")}</Text>
        </View>
      )}
    </Card>
  );
}

type IngredientRowProps = {
  ingredient: WeighedIngredient;
  shownUnit: string | null;
  isUnitMenuOpen: boolean;
  onToggleUnitMenu: () => void;
  onChooseUnit: (unit: string) => void;
};

function IngredientRow({ ingredient, shownUnit, isUnitMenuOpen, onToggleUnitMenu, onChooseUnit }: IngredientRowProps) {
  const unitChoices = convertibleUnits(ingredient);
  const isConvertible = unitChoices.length > 1 && ingredient.amount !== null;
  const convertedAmount = shownUnit && shownUnit !== ingredient.unit ? convertAmount(ingredient, shownUnit) : null;
  const amountText = convertedAmount ?? formatIngredientAmount(ingredient);
  const nameCell = (
    <View style={styles.ingredientNameCell}>
      <Text preset="body" style={styles.ingredientName}>{ingredient.name}</Text>
      {ingredient.food?.exact && <RegisteredNameMark />}
    </View>
  );

  if (!isConvertible) {
    return (
      <View style={[styles.ingredientItem, styles.ingredientRow]}>
        {nameCell}
        <Text preset="body" style={styles.ingredientAmount}>{amountText || "適量"}</Text>
      </View>
    );
  }

  return (
    <View style={styles.ingredientItem}>
      <View style={styles.ingredientRow}>
        {nameCell}
        <Pressable
          style={({ hovered, pressed }) => [styles.amountButton, (hovered || pressed) && pressedStyles.dim]}
          onPress={onToggleUnitMenu}
          hitSlop={hitSlopFor(iconSize.md)}
          accessibilityRole="button"
          accessibilityState={{ expanded: isUnitMenuOpen }}
        >
          <Text preset="body" style={[styles.ingredientAmount, styles.amountInline, convertedAmount && styles.convertedAmount]}>{amountText}</Text>
          <MaterialIcons name={isUnitMenuOpen ? "expand-less" : "expand-more"} size={iconSize.sm} color={colors.outline} />
        </Pressable>
      </View>
      {isUnitMenuOpen && (
        <View style={styles.unitMenu}>
          {unitChoices.map((unitChoice) => (
            <Chip key={unitChoice} label={unitChoice} isSelected={unitChoice === shownUnit} onPress={() => onChooseUnit(unitChoice)} />
          ))}
          <InfoButton about="単位の換算">{conversionBasisNote(ingredient)}</InfoButton>
        </View>
      )}
    </View>
  );
}

function useCookingReports(recipeId: string, areOpened: boolean) {
  const accessToken = useAuth().accessToken!;
  const { refreshNewCount } = useNewNotificationCount();
  const fetchShownReports = useCallback(
    (range: ListRange<"rows">) => fetchCookingReports(recipeId, range, accessToken).finally(refreshNewCount),
    [recipeId, accessToken, refreshNewCount]
  );
  return usePagedRequest(areOpened ? fetchShownReports : null, "作った報告を読み込めませんでした。");
}

type CookingReportFormProps = {
  recipeId: string;
  reportForm: ReturnType<typeof useValidatedForm<CookingReportDraft>>;
  onSent: () => void;
};

function CookingReportForm({ recipeId, reportForm, onSent }: CookingReportFormProps) {
  const accessToken = useAuth().accessToken!;
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const sendReport = reportForm.submitWith(async (report) => {
    try {
      await sendCookingReport(recipeId, report, accessToken);
      reportForm.reset();
      onSent();
    } catch (error) {
      toast.error("報告を送れませんでした。", { description: errorReason(error) });
    }
  });

  return (
    <View style={styles.reportForm}>
      <FormProvider {...reportForm}>
        <View style={styles.reportFields}>
          <ImageField name="image_url" label="写真" style={styles.reportImageField} onUploadingChange={setIsUploadingPhoto} />
          <TextField
            name="body"
            style={styles.reportText}
            multiline
            placeholder="じゃがいもが甘くて、家族に好評でした"
            maxLength={MAX_COOKING_REPORT_LENGTH}
          />
        </View>
      </FormProvider>
      <Button label="報告する" onPress={sendReport} isLoading={reportForm.isSubmitting} disabled={isUploadingPhoto} style={styles.sendButton} />
    </View>
  );
}

type CookingReportCardProps = {
  recipeId: string;
  report: CookingReport;
  onDeleted: () => void;
};

function CookingReportCard({ recipeId, report, onDeleted }: CookingReportCardProps) {
  const router = useRouter();
  const accessToken = useAuth().accessToken!;
  const [isDeleting, setIsDeleting] = useState(false);

  async function confirmAndDeleteReport() {
    if (!(await confirmAction("この報告を削除しますか？", "この操作は取り消せません。", "削除する"))) return;
    setIsDeleting(true);
    try {
      await deleteCookingReport(recipeId, report.id, accessToken);
      onDeleted();
    } catch (error) {
      toast.error("報告を削除できませんでした。", { description: errorReason(error) });
      setIsDeleting(false);
    }
  }

  return (
    <Card style={styles.report}>
      <View style={styles.reportHeader}>
        <Byline
          user={report.author}
          style={styles.byline}
          onPress={() => router.push({ pathname: "/tabs/user/[username]", params: { username: report.author.username } })}
        >
          {formatRelativeTime(report.created_at)}
        </Byline>
        {report.permissions.delete && <IconButton icon="delete-outline" label="削除" size="sm" onPress={confirmAndDeleteReport} disabled={isDeleting} />}
      </View>
      {report.body !== null && <Text preset="body">{report.body}</Text>}
      <RemoteImage uri={report.image_url} style={styles.stepImage} />
    </Card>
  );
}

type ProposalToParentProps = {
  recipe: RecipePage;
  onSent: (sentProposal: RecipePage["pending_proposal"]) => void;
  onRefused: () => void;
};

function ProposalToParent({ recipe, onSent, onRefused }: ProposalToParentProps) {
  const accessToken = useAuth().accessToken!;
  const proposalForm = useValidatedForm(proposalSchema, { title: "", reason: "" });
  const pendingProposal = recipe.pending_proposal;

  const sendProposal = proposalForm.submitWith(async ({ title, reason }) => {
    try {
      const sentProposal = await createPullRequest(recipe.id, { title, content: reason || undefined }, accessToken);
      toast.success("送りました。返事はプロフィールの「送った提案」で確認できます。");
      proposalForm.reset();
      onSent(sentProposal);
    } catch (error) {
      toast.error("提案を送れませんでした。", { description: errorReason(error) });
      if (error instanceof ApiError && error.status === 409) onRefused();
    }
  });

  return (
    <Section
      title="元のレシピに改良を提案する"
      info={
        pendingProposal
          ? "返事が来るか、自分で見送ると、新しい提案を出せます。"
          : `このアレンジで変えたところを${recipe.parent?.owner.username}さんに提案します。取り込まれると元のレシピに反映されます。`
      }
    >
      {pendingProposal ? (
        <ProposalRow proposal={pendingProposal}>
          {formatRelativeTime(pendingProposal.created_at)} ・ {PULL_REQUEST_STATUS_LABEL[pendingProposal.status]}
        </ProposalRow>
      ) : (
        <>
          <FormProvider {...proposalForm}>
            <TextField name="title" placeholder="何を変えましたか？" maxLength={MAX_NAME_LENGTH} />
            <TextField name="reason" placeholder="なぜ変えましたか？（任意）" multiline maxLength={MAX_TEXT_LENGTH} />
          </FormProvider>
          <Button label="提案を送る" onPress={sendProposal} isLoading={proposalForm.isSubmitting} style={styles.sendButton} />
        </>
      )}
    </Section>
  );
}

function SharePanel({ recipe }: { recipe: RecipePage }) {
  const [isCopied, setIsCopied] = useState(false);
  const recipeUrl = Linking.createURL(`/tabs/recipe/${recipe.id}`);
  const sharingText = formatRecipeForSharing(recipe, recipeUrl);

  async function copySharingText() {
    const wasCopied = await Clipboard.setStringAsync(sharingText);
    setIsCopied(wasCopied);
    if (!wasCopied) toast.error("コピーできませんでした。");
  }

  async function openShareMenu() {
    try {
      await Share.share({ title: recipe.title, message: sharingText, url: recipeUrl });
    } catch (error) {
      const isShareCancelled = error instanceof Error && error.name === "AbortError";
      if (!isShareCancelled) await copySharingText();
    }
  }

  return (
    <>
      <Card>
        <ScrollView style={styles.sharePreview} nestedScrollEnabled>
          <Text preset="meta" style={styles.sharePreviewText} selectable>
            {sharingText}
          </Text>
        </ScrollView>
      </Card>
      <View style={styles.shareActions}>
        <Button
          label={isCopied ? "コピーしました" : "テキストをコピー"}
          icon={isCopied ? "check" : "content-copy"}
          variant="secondary"
          onPress={copySharingText}
          style={styles.shareAction}
        />
        <Button label="共有メニュー" icon="ios-share" onPress={openShareMenu} style={styles.shareAction} />
      </View>
    </>
  );
}

function MembersPanel({ recipe }: { recipe: RecipePage }) {
  const router = useRouter();
  const accessToken = useAuth().accessToken!;
  const recipeId = recipe.id;
  const isOwner = recipe.permissions.admin;
  const isPrivate = recipe.visibility === "private";
  const fetchMembers = useCallback(() => fetchCollaborators(recipeId, accessToken), [recipeId, accessToken]);
  const { data: memberList, isLoading, setData: setMemberList } = useFocusedRequest(fetchMembers, "メンバーを読み込めませんでした。");
  const [isBusy, setIsBusy] = useState(false);

  function updateCollaborators(nextCollaboratorsFrom: (previousCollaborators: Collaborator[]) => Collaborator[]) {
    setMemberList((previousMemberList) => previousMemberList && { ...previousMemberList, collaborators: nextCollaboratorsFrom(previousMemberList.collaborators) });
  }

  async function runMemberAction(memberAction: () => Promise<void>, failureMessage: string) {
    setIsBusy(true);
    try {
      await memberAction();
    } catch (error) {
      toast.error(failureMessage, { description: errorReason(error) });
    } finally {
      setIsBusy(false);
    }
  }

  function addMember({ user_id: addedUserId, username, role }: Member) {
    return runMemberAction(async () => {
      const addedCollaborator = await addCollaborator(recipeId, username, role, accessToken);
      // A list read again in the meantime may already hold the new member.
      updateCollaborators((previousCollaborators) => [...previousCollaborators.filter(({ user_id }) => user_id !== addedUserId), addedCollaborator]);
    }, "メンバーを追加できませんでした。");
  }

  function changeMemberRole(member: Collaborator, role: CollaboratorRole) {
    runMemberAction(async () => {
      await setCollaboratorRole(recipeId, member.user_id, role, accessToken);
      updateCollaborators((previousCollaborators) => previousCollaborators.map((collaborator) => (collaborator.user_id === member.user_id ? { ...collaborator, role } : collaborator)));
    }, "役割を変更できませんでした。");
  }

  async function confirmAndLeaveRecipe(ownMembership: Collaborator) {
    if (!(await confirmAction("このレシピから抜けますか？", "非公開のあいだは見られなくなります。", "抜ける"))) return;
    runMemberAction(async () => {
      await removeCollaborator(recipeId, ownMembership.user_id, accessToken);
      router.replace("/tabs/post");
    }, "このレシピから抜けられませんでした。");
  }

  async function confirmAndRemoveMember(member: Collaborator) {
    if (!(await confirmAction(`${member.username}さんを外しますか？`, "外した人は、非公開のあいだは見られなくなります。", "外す"))) return;
    runMemberAction(async () => {
      await removeCollaborator(recipeId, member.user_id, accessToken);
      updateCollaborators((previousCollaborators) => previousCollaborators.filter((collaborator) => collaborator.user_id !== member.user_id));
    }, `${member.username}さんを外せませんでした。`);
  }

  if (isLoading) return <ActivityIndicator color={colors.roastedBean} />;
  if (memberList === null) return null;
  return (
    <>
      {isOwner && <MemberSearch isPrivate={isPrivate} members={memberList.collaborators} suggestedUsers={memberList.followed_users} onAdd={addMember} />}
      <ListRow leading={<Avatar user={memberList.owner} />} trailing={<Text preset="meta" style={styles.ownerLabel}>オーナー</Text>}>
        <Text preset="body" numberOfLines={2}>
          {memberList.owner.username}
          {isOwner ? "（あなた）" : ""}
        </Text>
      </ListRow>
      {memberList.collaborators.map((member) => (
        <MemberRow
          key={member.user_id}
          member={member}
          isPrivate={isPrivate}
          disabled={isBusy}
          onChangeRole={isOwner ? (role) => changeMemberRole(member, role) : undefined}
          onRemove={() => (isOwner ? confirmAndRemoveMember(member) : confirmAndLeaveRecipe(member))}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  thumbnail: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: radii.inner,
    borderCurve: "continuous",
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
  textWithInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  byline: {
    flexShrink: 1,
  },
  credit: {
    color: colors.mutedForest,
    textDecorationLine: "underline",
  },
  unitMenu: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.sm,
  },
  title: {
    flex: 1,
  },
  starButton: {
    minHeight: controlHeight.md,
    justifyContent: "center",
  },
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
    width: 36,
  },
  envValue: {
    flex: 1,
  },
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
    flexShrink: 1,
  },
  ingredientAmount: {
    flex: 1,
  },
  stepRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  stepBody: {
    flex: 1,
    gap: spacing.sm,
    paddingTop: (iconSize.md - textStyles.body.lineHeight) / 2,
  },
  stepImage: {
    width: "100%",
    maxWidth: 360,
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
  sendButton: {
    alignSelf: "flex-start",
  },
  reportForm: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  reportFields: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  reportImageField: {
    width: 96,
  },
  reportText: {
    flex: 1,
  },
  report: {
    gap: spacing.sm,
  },
  reportHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  sharePreview: {
    maxHeight: 196,
  },
  sharePreviewText: {
    color: colors.onSurface,
  },
  shareActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  shareAction: {
    flex: 1,
  },
  ownerLabel: {
    color: colors.outline,
  },
  sheet: {
    flex: 1,
    paddingTop: spacing.md,
    backgroundColor: colors.surface,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
  },
  sheetContent: {
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
});
