import { toast } from "sonner-native";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { FormProvider } from "react-hook-form";
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { colors, controlHeight, disabledStyle, hitSlopFor, iconSize, pressedStyles, radii, spacing } from "../../../../theme";
import { Text } from "../../../../components/ui/Text";
import { useAuth } from "../../../../context/AuthContext";
import {
  addCollaborator,
  convertAmount,
  convertibleUnits,
  forkRecipe,
  formatCommitDate,
  formatIngredientAmount,
  formatRecipeForSharing,
  formatRelativeTime,
  formatSetup,
  fetchCollaborators,
  fetchRecipePage,
  parseQuantity,
  removeCollaborator,
  setCollaboratorRole,
  starOrUnstarRecipe,
  VARIANT_LABEL,
  type Collaborator,
  type CollaboratorRole,
  type Ingredient,
} from "../../../../lib/api-recipe";
import { createPullRequest, PULL_REQUEST_STATUS_LABEL } from "../../../../lib/api-pull-request";
import { searchUsers, type UserSummary } from "../../../../lib/api-user";
import { ApiError, errorReason } from "../../../../lib/api";
import { confirmAction } from "../../../../lib/confirm";
import { MAX_NAME_LENGTH, MAX_TEXT_LENGTH, proposalSchema } from "../../../../lib/form-schemas";
import { useValidatedForm } from "../../../../hooks/useValidatedForm";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { StepNumber } from "../../../../components/recipe/StepNumber";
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
import { ProposerByline } from "../../../../components/proposal/ProposerByline";
import { ChoiceGroup } from "../../../../components/ui/ChoiceGroup";
import { SearchInput } from "../../../../components/ui/SearchInput";
import { Sheet } from "../../../../components/ui/Sheet";
import { TextField } from "../../../../components/ui/TextField";
import { NutritionSummary } from "../../../../components/recipe/NutritionSummary";
import { LoadingScreen } from "../../../../components/ui/LoadingScreen";
import { Card } from "../../../../components/ui/Card";
import { Screen } from "../../../../components/ui/Screen";

type RecipeTabKey = "recipe" | "history" | "proposals" | "arrangements";

const COLLABORATOR_ROLE_LABEL: Record<CollaboratorRole, string> = {
  viewer: "見るだけ",
  editor: "一緒に作る",
};

const MAX_USER_SUGGESTIONS = 8;
const USER_SEARCH_DEBOUNCE_MS = 250;

function conversionBasisNote(ingredient: Ingredient): string {
  const foodLabel = ingredient.food ? `食品成分表の「${ingredient.food.name}」` : "この材料";
  const weightFacts = [
    ingredient.grams_per_ml ? `大さじ1 = ${Math.round(ingredient.grams_per_ml * 15 * 10) / 10}g` : null,
    ingredient.grams_per_piece && ingredient.unit ? `1${ingredient.unit} = ${ingredient.grams_per_piece}g` : null,
  ].filter(Boolean);
  if (weightFacts.length === 0) return "重さの分からない材料なので、gとの換算はしません。";
  return `${foodLabel}として ${weightFacts.join("、")} で換算します。`;
}

// The router keeps this screen mounted when only the id changes; the key keeps an unsent proposal
// from moving on to the next recipe.
export default function RecipeDetailScreen() {
  const { id: recipeId } = useLocalSearchParams<{ id: string }>();
  return <RecipeDetail key={recipeId} recipeId={recipeId} />;
}

function RecipeDetail({ recipeId }: { recipeId: string }) {
  const router = useRouter();
  const auth = useAuth();
  const accessToken = auth.accessToken!;
  const viewerId = auth.account?.user_id;

  const fetchShownRecipePage = useCallback(() => fetchRecipePage(recipeId, accessToken), [recipeId, accessToken]);
  const { data: recipe, isLoading, reload, setData: setRecipe } = useFocusedRequest(fetchShownRecipePage, "レシピを読み込めませんでした。");

  const [selectedTab, setSelectedTab] = useState<RecipeTabKey>("recipe");
  const [isForking, setIsForking] = useState(false);
  const [isStarring, setIsStarring] = useState(false);
  const [shownPanel, setShownPanel] = useState<"share" | "members" | null>(null);
  const [shownUnits, setShownUnits] = useState<Record<string, string>>({});
  const [unitMenuKey, setUnitMenuKey] = useState<string | null>(null);
  const proposalForm = useValidatedForm(proposalSchema, { title: "", reason: "" });
  const [sharedRecipe, setSharedRecipe] = useState({ url: "", text: "" });
  const [isCopied, setIsCopied] = useState(false);

  const [memberList, setMemberList] = useState<Awaited<ReturnType<typeof fetchCollaborators>> | null>(null);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [isMemberBusy, setIsMemberBusy] = useState(false);
  const [typedMemberName, setTypedMemberName] = useState("");
  const [foundUsers, setFoundUsers] = useState<UserSummary[] | null>(null);
  const searchedMemberName = typedMemberName.trim();

  useEffect(() => {
    if (!searchedMemberName) return;
    let isCancelled = false;
    const debounceTimer = setTimeout(() => {
      searchUsers(searchedMemberName, accessToken)
        .then((users) => !isCancelled && setFoundUsers(users))
        .catch((error: unknown) => {
          if (isCancelled) return;
          setFoundUsers(null);
          toast.error("ユーザーを検索できませんでした。", { description: errorReason(error) });
        });
    }, USER_SEARCH_DEBOUNCE_MS);
    return () => {
      isCancelled = true;
      clearTimeout(debounceTimer);
    };
  }, [searchedMemberName, accessToken]);

  function selectTab(tab: RecipeTabKey) {
    setSelectedTab(tab);
    proposalForm.reset();
  }

  async function createArrangement() {
    if (!recipe) return;
    setIsForking(true);
    try {
      const arrangement = await forkRecipe(recipe.id, accessToken);
      router.push({ pathname: "/tabs/post/write", params: { id: arrangement.id } });
    } catch (error) {
      toast.error("アレンジを作れませんでした。", { description: errorReason(error) });
    } finally {
      setIsForking(false);
    }
  }

  async function toggleStar() {
    if (!recipe) return;
    setIsStarring(true);
    try {
      const starChange = await starOrUnstarRecipe(recipe.id, !recipe.starred, accessToken);
      setRecipe((previousRecipe) => previousRecipe && { ...previousRecipe, ...starChange });
    } catch (error) {
      toast.error("いいねできませんでした。", { description: errorReason(error) });
    } finally {
      setIsStarring(false);
    }
  }

  const sendProposal = proposalForm.submitWith(async ({ title, reason }) => {
    try {
      const sentProposal = await createPullRequest(recipeId, { title, content: reason || undefined }, accessToken);
      toast.success("送りました。返事はプロフィールの「送った提案」で確認できます。");
      proposalForm.reset();
      setRecipe((previousRecipe) => previousRecipe && { ...previousRecipe, pending_proposal: sentProposal });
    } catch (error) {
      toast.error("提案を送れませんでした。", { description: errorReason(error) });
      if (error instanceof ApiError && error.status === 409) reload();
    }
  });

  function openSharePanel() {
    if (!recipe) return;
    const url = Linking.createURL(`/tabs/recipe/${recipe.id}`);
    setSharedRecipe({ url, text: formatRecipeForSharing(recipe, url) });
    setIsCopied(false);
    setShownPanel("share");
  }

  async function copySharingText() {
    const wasCopied = await Clipboard.setStringAsync(sharedRecipe.text);
    setIsCopied(wasCopied);
    if (!wasCopied) toast.error("コピーできませんでした。");
  }

  async function openShareMenu() {
    if (!recipe) return;
    try {
      await Share.share({ title: recipe.title, message: sharedRecipe.text, url: sharedRecipe.url });
    } catch (error) {
      const isShareCancelled = error instanceof Error && error.name === "AbortError";
      if (!isShareCancelled) await copySharingText();
    }
  }

  async function openMembersPanel() {
    setMemberList(null);
    setTypedMemberName("");
    setFoundUsers(null);
    setIsLoadingMembers(true);
    setShownPanel("members");
    try {
      setMemberList(await fetchCollaborators(recipeId, accessToken));
    } catch (error) {
      toast.error("メンバーを読み込めませんでした。", { description: errorReason(error) });
    } finally {
      setIsLoadingMembers(false);
    }
  }

  function updateCollaborators(nextCollaboratorsFrom: (previousCollaborators: Collaborator[]) => Collaborator[]) {
    setMemberList((previousMemberList) => previousMemberList && { ...previousMemberList, collaborators: nextCollaboratorsFrom(previousMemberList.collaborators) });
  }

  async function runMemberAction(memberAction: () => Promise<void>, failureMessage: string) {
    setIsMemberBusy(true);
    try {
      await memberAction();
    } catch (error) {
      toast.error(failureMessage, { description: errorReason(error) });
    } finally {
      setIsMemberBusy(false);
    }
  }

  function addMember(user: UserSummary, role: CollaboratorRole) {
    setTypedMemberName("");
    runMemberAction(async () => {
      const addedCollaborator = await addCollaborator(recipeId, user.username, role, accessToken);
      // A list opened again in the meantime may already hold the new member.
      updateCollaborators((previousCollaborators) => [...previousCollaborators.filter(({ user_id }) => user_id !== user.user_id), addedCollaborator]);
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

  if (isLoading) return <LoadingScreen />;
  if (!recipe) return <EmptyState icon="error-outline">レシピを読み込めませんでした</EmptyState>;

  const isOwner = recipe.permissions.admin;
  const canEdit = recipe.permissions.push;
  const isPrivate = recipe.visibility === "private";
  const badges = [
    isPrivate && <Badge key="visibility" label="非公開" variant="outlined" />,
    recipe.variant !== "original" && <Badge key="variant" label={VARIANT_LABEL[recipe.variant]} variant="soft" />,
  ].filter(Boolean);
  const { parent: parentRecipe, pending_proposal: pendingProposal, arrangements, other_setup_recipes: otherSetups, serving_variants: servingVariants, open_pull_requests_count: openProposalCount } = recipe;
  const recipeTabs: { key: RecipeTabKey; label: string }[] = [
    { key: "recipe", label: "レシピ" },
    { key: "history", label: `歩み ${recipe.commits_count}` },
    { key: "proposals", label: openProposalCount > 0 ? `提案 ${openProposalCount}` : "提案" },
    { key: "arrangements", label: `アレンジ ${arrangements.length + otherSetups.length}` },
  ];

  const ingredientRows = recipe.ingredients.map((ingredient, index) => {
    const ingredientKey = ingredient.id ?? String(index);
    const unitChoices = convertibleUnits(ingredient);
    const isConvertible = unitChoices.length > 1 && parseQuantity(ingredient.amount) !== null;
    const shownUnit = shownUnits[ingredientKey] ?? ingredient.unit;
    const convertedAmount = shownUnit && shownUnit !== ingredient.unit ? convertAmount(ingredient, shownUnit) : null;
    const amountText = formatIngredientAmount(convertedAmount ? { amount: convertedAmount, unit: shownUnit } : ingredient);
    if (!isConvertible) {
      return (
        <View key={ingredientKey} style={[styles.ingredientItem, styles.ingredientRow]}>
          <View style={styles.ingredientNameCell}>
            <Text preset="body" style={styles.ingredientName}>{ingredient.name}</Text>
          </View>
          <Text preset="bodyStrong" style={styles.ingredientAmount}>{amountText || "適量"}</Text>
        </View>
      );
    }

    const isUnitMenuOpen = unitMenuKey === ingredientKey;
    return (
      <View key={ingredientKey} style={styles.ingredientItem}>
        <View style={styles.ingredientRow}>
          <View style={styles.ingredientNameCell}>
            <Text preset="body" style={styles.ingredientName}>{ingredient.name}</Text>
            <RegisteredNameMark isRegistered={ingredient.food != null} />
          </View>
          <Pressable
            style={({ pressed }) => [styles.amountButton, pressed && pressedStyles.dim]}
            onPress={() => setUnitMenuKey(isUnitMenuOpen ? null : ingredientKey)}
            hitSlop={hitSlopFor(iconSize.md)}
            accessibilityRole="button"
            accessibilityState={{ expanded: isUnitMenuOpen }}
          >
            <Text preset="bodyStrong" style={[styles.ingredientAmount, styles.amountInline, convertedAmount && styles.convertedAmount]}>{amountText}</Text>
            <MaterialIcons name={isUnitMenuOpen ? "expand-less" : "expand-more"} size={iconSize.sm} color={colors.outline} />
          </Pressable>
        </View>
        {isUnitMenuOpen && (
          <>
            <ChipRow>
              {unitChoices.map((unitChoice) => (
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
            <Text preset="hint">{conversionBasisNote(ingredient)}</Text>
          </>
        )}
      </View>
    );
  });

  const pendingProposalRow = pendingProposal && (
    <>
      <Text preset="hint">このアレンジからの提案は、返事待ちです。返事が来るか、自分で見送ると、新しく出せます。</Text>
      <ListRow onPress={() => router.push(`/tabs/recipe/proposal/${pendingProposal.id}`)}>
        <Text preset="itemTitle" numberOfLines={2}>
          {pendingProposal.title}
        </Text>
        <Text preset="meta">
          {formatRelativeTime(pendingProposal.created_at)} ・ {PULL_REQUEST_STATUS_LABEL[pendingProposal.status]}
        </Text>
      </ListRow>
    </>
  );
  const proposalFields = (
    <>
      <Text preset="hint">
        このアレンジで変えたところを{parentRecipe?.owner.username}さんに提案します。取り込まれると元のレシピに反映されます。
      </Text>
      <FormProvider {...proposalForm}>
        <TextField name="title" placeholder="何を変えましたか？" maxLength={MAX_NAME_LENGTH} />
        <TextField name="reason" placeholder="なぜ変えましたか？（任意）" multiline maxLength={MAX_TEXT_LENGTH} />
      </FormProvider>
      <Button label="提案を送る" onPress={sendProposal} isLoading={proposalForm.isSubmitting} style={styles.sendButton} />
    </>
  );

  const servingsRow = recipe.servings !== null && (
    <View style={styles.envRow}>
      <Text preset="meta" style={styles.envLabel}>人数</Text>
      <Text preset="body" style={styles.envValue}>{recipe.servings}人分</Text>
    </View>
  );
  const otherServingsRow = servingVariants.length > 0 && (
    <View style={styles.envRow}>
      <Text preset="meta" style={styles.envLabel}>ほか</Text>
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
  );
  const toolsRow = recipe.tools.length > 0 && (
    <View style={styles.envRow}>
      <Text preset="meta" style={styles.envLabel}>器具</Text>
      <Text preset="body" style={styles.envValue}>{recipe.tools.join("・")}</Text>
    </View>
  );

  let tabContent: ReactNode;
  switch (selectedTab) {
    case "recipe":
      tabContent = (
        <>
          {(servingsRow || toolsRow) && (
            <Card style={styles.environmentRows}>
              {servingsRow}
              {otherServingsRow}
              {toolsRow}
            </Card>
          )}

          {recipe.ingredients.length > 0 && (
            <Section title="材料">
              <View style={styles.ingredientTable}>{ingredientRows}</View>
            </Section>
          )}

          {recipe.steps.length > 0 && (
            <Section title="作り方">
              {recipe.steps.map((step, index) => (
                <View key={step.id ?? index} style={styles.stepRow}>
                  <StepNumber number={index + 1} />
                  <View style={styles.stepBody}>
                    <Text preset="body">{step.body}</Text>
                    <RemoteImage uri={step.image_url} style={styles.stepImage} />
                  </View>
                </View>
              ))}
            </Section>
          )}

          {recipe.ingredients.length > 0 && (
            <Section title="塩分・糖質の目安">
              <NutritionSummary nutrition={recipe.nutrition} />
            </Section>
          )}
        </>
      );
      break;
    case "history":
      tabContent = (
        <Section
          title="変更履歴"
          count={recipe.commits_count}
          action={
            recipe.commits_count > recipe.recent_commits.length && (
              <Button label="すべて見る" variant="text" onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits`)} />
            )
          }
        >
          {recipe.recent_commits.map((commit) => (
            <ListRow
              key={commit.sha}
              leading={<View style={styles.timelineDot} />}
              onPress={() => router.push(`/tabs/recipe/${recipe.id}/commits/${commit.sha}`)}
            >
              <Text preset="itemTitle" numberOfLines={2}>
                {commit.message}
              </Text>
              <Text preset="meta" numberOfLines={2}>
                {commit.author.username ?? "unknown"} ・ {formatCommitDate(commit.date)}
              </Text>
            </ListRow>
          ))}
        </Section>
      );
      break;
    case "proposals":
      tabContent = (
        <View style={styles.tabSections}>
          {isOwner && parentRecipe !== null && (
            <Section title="元のレシピに改良を提案する">{pendingProposalRow ?? proposalFields}</Section>
          )}

          <Section
            title={isOwner ? "届いた改良提案" : "改良提案"}
            count={recipe.pull_requests.length}
            action={openProposalCount > 0 && <Text preset="hint">返事待ち {openProposalCount}</Text>}
          >
            {recipe.pull_requests.length === 0 && <EmptyState icon="inbox">まだ提案はありません</EmptyState>}
            {recipe.pull_requests.map((pullRequest) => (
              <ListRow key={pullRequest.id} onPress={() => router.push(`/tabs/recipe/proposal/${pullRequest.id}`)}>
                <Text preset="itemTitle" numberOfLines={2}>
                  {pullRequest.title}
                </Text>
                <ProposerByline proposer={pullRequest.proposer} />
                <Text preset="meta" numberOfLines={2}>
                  {formatRelativeTime(pullRequest.created_at)} ・ {PULL_REQUEST_STATUS_LABEL[pullRequest.status]}
                </Text>
              </ListRow>
            ))}
          </Section>
        </View>
      );
      break;
    case "arrangements":
      tabContent = (
        <View style={styles.tabSections}>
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
                <Text preset="itemTitle" numberOfLines={2}>
                  {node.title}
                </Text>
                <Text preset="meta" numberOfLines={2}>
                  {node.owner.username} ・ {VARIANT_LABEL[node.variant]} ・ いいね {node.stars_count}
                </Text>
              </ListRow>
            ))}
          </Section>

          {otherSetups.length > 0 && (
            <Section title="ほかの人数・環境で作る" count={otherSetups.length}>
              {otherSetups.map((node) => (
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
              ))}
            </Section>
          )}
        </View>
      );
      break;
  }

  const youSuffix = (userId: number) => (userId === viewerId ? "（あなた）" : "");

  const memberIds = memberList?.collaborators.map((member) => member.user_id) ?? [];
  const suggestedUsers = (searchedMemberName ? foundUsers : memberList?.followed_users) ?? [];
  const memberSuggestions = suggestedUsers.filter((user) => user.user_id !== viewerId && !memberIds.includes(user.user_id)).slice(0, MAX_USER_SUGGESTIONS);
  const addMemberLabel = isPrivate ? "見られる人・一緒に作る人を追加" : "一緒に作る人を追加";
  const addedRole = isPrivate ? "viewer" : "editor";

  let memberSearchResult: ReactNode = null;
  if (memberSuggestions.length > 0) {
    memberSearchResult = (
      <ChipRow layout="scroll">
        {memberSuggestions.map((user) => (
          <Chip key={user.user_id} label={user.username} leading={<Avatar user={user} />} onPress={() => addMember(user, addedRole)} />
        ))}
      </ChipRow>
    );
  } else if (searchedMemberName !== "" && foundUsers !== null) {
    memberSearchResult = <Text preset="meta">見つかりませんでした。</Text>;
  }

  const memberRows = memberList?.collaborators.map((member) => {
    const isIdleViewer = !isPrivate && member.role === "viewer";
    return (
      <View key={member.user_id} style={styles.memberBlock}>
        <View style={styles.memberRow}>
          <View style={[styles.memberRow, styles.memberDetails, isIdleViewer && disabledStyle]}>
            <Avatar user={member} />
            <Text preset="body" style={styles.memberName} numberOfLines={1}>
              {member.username}
              {youSuffix(member.user_id)}
            </Text>
            {isOwner && (
              <>
                <ChoiceGroup
                  options={[
                    { key: "viewer", label: COLLABORATOR_ROLE_LABEL.viewer, disabled: !isPrivate },
                    { key: "editor", label: COLLABORATOR_ROLE_LABEL.editor },
                  ]}
                  selectedKey={member.role}
                  onSelect={(role) => changeMemberRole(member, role)}
                  disabled={isMemberBusy}
                />
                <IconButton icon="close" label={`${member.username}さんを外す`} onPress={() => confirmAndRemoveMember(member)} disabled={isMemberBusy} />
              </>
            )}
            {!isOwner && <Text preset="meta" style={styles.memberRole}>{COLLABORATOR_ROLE_LABEL[member.role]}</Text>}
          </View>
          {!isOwner && member.user_id === viewerId && (
            <Button label="抜ける" variant="destructive" onPress={() => confirmAndLeaveRecipe(member)} disabled={isMemberBusy} />
          )}
        </View>
        {isIdleViewer && <Text preset="meta" style={styles.idleNote}>公開中はだれでも見られます</Text>}
      </View>
    );
  });

  return (
    <Screen preset="fixed">
      <Stack.Screen
        options={{
          title: recipe.title,
          headerRight: () => (
            <View style={styles.headerActions}>
              {recipe.permissions.member && <IconButton icon="group" label="メンバー" onPress={openMembersPanel} />}
              <IconButton icon="ios-share" label="共有" onPress={openSharePanel} />
              <AccountButton />
            </View>
          ),
        }}
      />
      <KeyboardAwareScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bottomOffset={spacing.xxxl}>
        <RemoteImage uri={recipe.thumbnail} style={styles.thumbnail} />

        <View style={styles.headerBlock}>
          <View style={styles.titleRow}>
            <Text preset="title" style={styles.title}>{recipe.title}</Text>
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
          <Byline user={recipe.owner} onPress={() => router.push({ pathname: "/tabs/user/[username]", params: { username: recipe.owner.username } })}>
            {recipe.changes_count}回改良 ・ {formatRelativeTime(recipe.updated_at)}
          </Byline>
          {badges.length > 0 && <ChipRow>{badges}</ChipRow>}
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

        {canEdit ? (
          <Button
            label="編集する"
            icon="edit"
            onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: recipe.id } })}
          />
        ) : (
          <Button label="アレンジして作る" icon="fork-right" onPress={createArrangement} isLoading={isForking} />
        )}
        <ChoiceGroup variant="tabs" options={recipeTabs} selectedKey={selectedTab} onSelect={selectTab} />

        {tabContent}
      </KeyboardAwareScrollView>

      <Sheet isVisible={shownPanel === "share"} title="共有" onClose={() => setShownPanel(null)}>
        <Text preset="hint">
          投稿サイトの入力欄に合わせた形で書き出しました。コピーして貼り付けるか、共有メニューから送れます。写真はレシピの写真をそのまま使ってください。
        </Text>
        <Card>
          <ScrollView style={styles.sharePreview} nestedScrollEnabled>
            <Text preset="hint" style={styles.sharePreviewText} selectable>
              {sharedRecipe.text}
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
      </Sheet>
      <Sheet isVisible={shownPanel === "members"} title="メンバー" onClose={() => setShownPanel(null)}>
        {isLoadingMembers && <ActivityIndicator color={colors.roastedBean} />}
        {memberList !== null && isOwner && (
          <View style={styles.memberSearch}>
            <Text preset="metaStrong">{addMemberLabel}</Text>
            <View style={styles.memberSearchField}>
              <SearchInput
                icon="person-add-alt"
                value={typedMemberName}
                onChangeText={setTypedMemberName}
                placeholder="ユーザー名で探す"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {memberSearchResult}
            </View>
          </View>
        )}
        {memberList !== null && (
          <View style={styles.memberRows}>
            <View style={styles.memberRow}>
              <Avatar user={memberList.owner} />
              <Text preset="body" style={styles.memberName} numberOfLines={1}>
                {memberList.owner.username}
                {youSuffix(memberList.owner.user_id)}
              </Text>
              <Text preset="meta" style={styles.ownerLabel}>オーナー</Text>
            </View>
            {memberRows}
          </View>
        )}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
  tabSections: {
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
    flex: 1,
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
  },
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
  sendButton: {
    alignSelf: "flex-start",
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
  memberSearch: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  memberSearchField: {
    gap: spacing.sm,
  },
  memberRows: {
    gap: spacing.xs,
  },
  memberBlock: {
    gap: spacing.xxs,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: controlHeight.md,
  },
  memberDetails: {
    flex: 1,
  },
  memberName: {
    flex: 1,
  },
  ownerLabel: {
    color: colors.outline,
    paddingRight: spacing.xs,
  },
  memberRole: {
    color: colors.mutedForest,
  },
  idleNote: {
    marginLeft: spacing.xxxl,
  },
});
