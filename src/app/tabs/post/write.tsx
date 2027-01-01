import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { Controller, FormProvider, useFieldArray, useWatch, type UseFieldArrayReturn } from "react-hook-form";
import { StyleSheet, Switch, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { toast } from "sonner-native";
import { controlHeight, iconSize, spacing } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { useFocusedRequest } from "../../../hooks/useFocusedRequest";
import { useValidatedForm } from "../../../hooks/useValidatedForm";
import { ApiError, errorReason } from "../../../lib/api";
import {
  fetchCollaborators,
  fetchEditableRecipe,
  recognizeIngredient,
  saveMembers,
  saveRecipe,
  type Member,
  type RecipeDraft,
} from "../../../lib/api-recipe";
import type { Person, Visibility } from "../../../lib/api-schema";
import { fetchFollowedUsers } from "../../../lib/api-user";
import { MAX_AMOUNT_LENGTH, MAX_NAME_LENGTH, MAX_RECIPE_LINES, MAX_TEXT_LENGTH, recipeSchema } from "../../../lib/form-schemas";
import { addTool } from "../../../lib/recipe-format";
import { ImageField } from "../../../components/form/ImageField";
import { RegisteredNameMark } from "../../../components/form/RegisteredNameMark";
import { ServingsStepper } from "../../../components/form/ServingsStepper";
import { TagInput } from "../../../components/form/TagInput";
import { StepNumber } from "../../../components/recipe/StepNumber";
import { MemberRow, MemberSearch } from "../../../components/user/UserList";
import { TextField } from "../../../components/ui/TextField";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import type { IconName } from "../../../components/ui/icons";
import { EmptyState } from "../../../components/ui/EmptyState";
import { IconButton } from "../../../components/ui/IconButton";
import { InputBox } from "../../../components/ui/InputBox";
import { LoadingScreen } from "../../../components/ui/LoadingScreen";
import { Section } from "../../../components/ui/Section";
import { SettingRow } from "../../../components/ui/SettingRow";
import { Screen } from "../../../components/ui/Screen";

const RECOGNITION_DELAY_MS = 250;

const EMPTY_INGREDIENT = { id: null, name: "", amount: "", registered: false };
const EMPTY_STEP = { id: null, body: "", image_url: null };

type RecipeForm = RecipeDraft & { members: Member[] };
type SavedRecipe = { formValues: RecipeForm; followedUsers: Person[] };

const NEW_RECIPE: RecipeForm = {
  id: null,
  title: "",
  description: "",
  thumbnail: null,
  servings: 2,
  tools: [],
  ingredients: [EMPTY_INGREDIENT],
  steps: [EMPTY_STEP],
  visibility: "public",
  commit_message: "",
  expected_head: null,
  members: [],
};

const VISIBILITY_LOOK: Record<Visibility, { icon: IconName; title: string }> = {
  public: { icon: "public", title: "公開" },
  private: { icon: "lock", title: "非公開" },
};

async function fetchSavedRecipe(recipeId: string, accessToken: string): Promise<SavedRecipe> {
  const [recipe, { collaborators, followed_users: followedUsers }] = await Promise.all([
    fetchEditableRecipe(recipeId, accessToken),
    fetchCollaborators(recipeId, accessToken),
  ]);
  return { formValues: { ...recipe, members: collaborators }, followedUsers };
}

function changedFields(before: RecipeForm, after: RecipeForm) {
  return Object.fromEntries(Object.entries(after).filter(([fieldName, fieldValue]) => JSON.stringify(fieldValue) !== JSON.stringify(before[fieldName as keyof RecipeForm])));
}

const hasChanges = (before: RecipeForm, after: RecipeForm) => Object.keys(changedFields(before, after)).length > 0;

// The router keeps this screen mounted when only the id changes, so the key gives each recipe an
// editor of its own; unsaved edits of one recipe must never reach another.
export default function RecipeEditorScreen() {
  const { id: editingRecipeId } = useLocalSearchParams<{ id?: string }>();
  return <RecipeEditor key={editingRecipeId ?? "new"} editingRecipeId={editingRecipeId} />;
}

function RecipeEditor({ editingRecipeId }: { editingRecipeId?: string }) {
  const router = useRouter();
  const auth = useAuth();
  const accessToken = auth.accessToken!;
  const ownUsername = auth.account!.username;

  const recipeForm = useValidatedForm(recipeSchema, NEW_RECIPE);
  const { getValues, reset } = recipeForm;

  const loadRecipe = useCallback(
    async (openRecipe: SavedRecipe | null) => {
      const latestRecipe = await fetchSavedRecipe(editingRecipeId!, accessToken);
      if (!openRecipe) return latestRecipe;
      const isEdited = hasChanges(openRecipe.formValues, getValues());
      const isOutdated = hasChanges(openRecipe.formValues, latestRecipe.formValues);
      return isOutdated && !isEdited ? latestRecipe : { ...latestRecipe, formValues: openRecipe.formValues };
    },
    [editingRecipeId, accessToken, getValues],
  );
  const savedRecipe = useFocusedRequest(
    editingRecipeId ? loadRecipe : null,
    "レシピを読み込めませんでした。",
  );
  const savedValues = savedRecipe.data?.formValues;
  const uneditedValues = useRef(NEW_RECIPE);
  useEffect(() => {
    if (!savedValues) return;
    const editedValues = changedFields(uneditedValues.current, getValues());
    uneditedValues.current = savedValues;
    reset({ ...savedValues, ...editedValues });
  }, [savedValues, getValues, reset]);
  const loadFollowedUsers = useCallback(
    async () => (await fetchFollowedUsers(ownUsername, {}, accessToken)).rows,
    [ownUsername, accessToken],
  );
  const followedUsers = useFocusedRequest(
    editingRecipeId ? null : loadFollowedUsers,
    "フォロー中の人を読み込めませんでした。",
  );
  const ingredientLines = useFieldArray({
    control: recipeForm.control,
    name: "ingredients",
  });
  const stepLines = useFieldArray({
    control: recipeForm.control,
    name: "steps",
  });
  const memberLines = useFieldArray({
    control: recipeForm.control,
    name: "members",
  });
  const visibility = useWatch({
    control: recipeForm.control,
    name: "visibility",
  });
  const isIngredientListFull = ingredientLines.fields.length >= MAX_RECIPE_LINES;
  const isStepListFull = stepLines.fields.length >= MAX_RECIPE_LINES;
  const [typedToolName, setTypedToolName] = useState("");
  const [uploadingPhotoCount, setUploadingPhotoCount] = useState(0);

  function countUploadingPhotos(isUploading: boolean) {
    setUploadingPhotoCount((previousCount) => previousCount + (isUploading ? 1 : -1));
  }

  async function takeInChangesOfOthers(recipeId: string) {
    const latestRecipe = await fetchSavedRecipe(recipeId, accessToken).catch(() => null);
    const isChangedByOthers = latestRecipe !== null && latestRecipe.formValues.expected_head !== getValues("expected_head");
    if (isChangedByOthers) savedRecipe.setData(() => latestRecipe);
    return isChangedByOthers;
  }

  async function sendRecipe({ members, ...recipe }: RecipeForm) {
    const changedVisibility = recipe.visibility === savedValues?.visibility ? null : recipe.visibility;
    let savedRecipeId: string;
    try {
      ({ id: savedRecipeId } = await saveRecipe({ ...recipe, visibility: changedVisibility, tools: addTool(recipe.tools, typedToolName) }, accessToken));
    } catch (error) {
      const isConflict = editingRecipeId && error instanceof ApiError && error.status === 409;
      if (isConflict && (await takeInChangesOfOthers(editingRecipeId))) {
        toast.error("編集中に、このレシピが変更されました。", {
          description: "直していない項目は最新にしました。もう一度保存すると、直した項目は今の入力で上書きします。",
          duration: 10_000,
        });
      } else {
        toast.error("レシピを保存できませんでした。", { description: errorReason(error) });
      }
      return;
    }
    try {
      await saveMembers(savedRecipeId, savedValues?.members ?? [], members, accessToken);
    } catch (error) {
      toast.error("メンバーを保存できませんでした。", {
        description: errorReason(error),
      });
    }
    router.dismissTo("/tabs/post");
    router.push(`/tabs/recipe/${savedRecipeId}`);
  }

  if (savedRecipe.isLoading) return <LoadingScreen />;
  if (editingRecipeId && !savedRecipe.data) return <EmptyState icon="error-outline">レシピを読み込めませんでした</EmptyState>;

  const ingredientRows = ingredientLines.fields.map((ingredientLine, index) => (
    <View key={ingredientLine.id} style={styles.rowContent}>
      <Controller
        control={recipeForm.control}
        name={`ingredients.${index}`}
        exact={false}
        render={({ field: { value: ingredient, onChange: changeIngredient } }) => (
          <IngredientNameInput ingredient={ingredient} onChange={changeIngredient} />
        )}
      />
      <TextField
        name={`ingredients.${index}.amount`}
        style={styles.ingredientAmount}
        placeholder="200g、大さじ1"
        maxLength={MAX_AMOUNT_LENGTH}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <RowControls lines={ingredientLines} rowIndex={index} />
    </View>
  ));

  return (
    <Screen preset="form">
      <Stack.Screen
        options={{ title: editingRecipeId ? "レシピを編集" : "レシピを書く" }}
      />
      <FormProvider {...recipeForm}>
        <View style={styles.row}>
          <ImageField
            name="thumbnail"
            label="写真を追加"
            style={styles.thumbnailField}
            onUploadingChange={countUploadingPhotos}
          />
          <View style={styles.column}>
            <SettingRow title="タイトル*">
              <TextField
                name="title"
                placeholder="我が家の煮込みハンバーグ"
                maxLength={MAX_NAME_LENGTH}
              />
            </SettingRow>
            <SettingRow title="説明">
              <TextField
                name="description"
                multiline
                placeholder="このレシピのこだわりやポイント"
                maxLength={MAX_TEXT_LENGTH}
              />
            </SettingRow>
          </View>
        </View>

        <Section title="作る環境">
          <Card style={styles.cardRows}>
            <SettingRow title="何人分">
              <ServingsStepper variant="typed" />
            </SettingRow>
            <SettingRow title="器具">
              <TagInput typedText={typedToolName} onChangeTypedText={setTypedToolName} placeholder="IH、フライパン、電子レンジ など" />
            </SettingRow>
          </Card>
        </Section>

        <Section title="材料">
          {ingredientRows.length > 0 && <Card style={styles.cardRows}>{ingredientRows}</Card>}
          <Button
            label={isIngredientListFull ? `材料は${MAX_RECIPE_LINES}行まで` : "材料を追加"}
            icon="add"
            variant="dashed"
            onPress={() => ingredientLines.append(EMPTY_INGREDIENT)}
            disabled={isIngredientListFull}
          />
        </Section>

        <Section title="作り方">
          {stepLines.fields.map((stepLine, index) => (
            <Card key={stepLine.id} style={styles.editableRow}>
              <View style={styles.rowHeader}>
                <StepNumber number={index + 1} />
                <RowControls lines={stepLines} rowIndex={index} />
              </View>
              <View style={styles.rowContent}>
                <TextField
                  name={`steps.${index}.body`}
                  style={styles.stepText}
                  multiline
                  placeholder="手順を入力"
                  maxLength={MAX_TEXT_LENGTH}
                />
                <ImageField
                  name={`steps.${index}.image_url`}
                  label="写真"
                  style={styles.stepImageField}
                  onUploadingChange={countUploadingPhotos}
                />
              </View>
            </Card>
          ))}
          <Button
            label={isStepListFull ? `手順は${MAX_RECIPE_LINES}行まで` : "手順を追加"}
            icon="add"
            variant="dashed"
            onPress={() => stepLines.append(EMPTY_STEP)}
            disabled={isStepListFull}
          />
        </Section>

        {visibility !== null && (
          <Card style={styles.cardRows}>
            <SettingRow
              {...VISIBILITY_LOOK[visibility]}
              control={
                <Switch
                  value={visibility === "public"}
                  onValueChange={(shouldBePublic) =>
                    recipeForm.setValue(
                      "visibility",
                      shouldBePublic ? "public" : "private",
                      { shouldDirty: true },
                    )
                  }
                />
              }
            />
            <MemberSearch
              isPrivate={visibility === "private"}
              members={memberLines.fields}
              suggestedUsers={savedRecipe.data?.followedUsers ?? followedUsers.data ?? []}
              onAdd={(member) => memberLines.append(member)}
            />
            {memberLines.fields.map((member, index) => (
              <MemberRow
                key={member.user_id}
                member={member}
                isPrivate={visibility === "private"}
                onChangeRole={(role) => memberLines.update(index, { ...member, role })}
                onRemove={() => memberLines.remove(index)}
              />
            ))}
          </Card>
        )}

        <SettingRow title="変更メモ*">
          <TextField name="commit_message" placeholder="手順を修正" maxLength={MAX_NAME_LENGTH} />
        </SettingRow>

        <Button
          label="保存する"
          size="lg"
          onPress={recipeForm.submitWith(sendRecipe)}
          isLoading={recipeForm.isSubmitting}
          disabled={uploadingPhotoCount > 0}
        />
      </FormProvider>
    </Screen>
  );
}

function RowControls({ lines, rowIndex }: { lines: Pick<UseFieldArrayReturn, "fields" | "move" | "remove">; rowIndex: number }) {
  return (
    <View style={styles.rowControls}>
      <IconButton icon="arrow-upward" label="上へ" onPress={() => lines.move(rowIndex, rowIndex - 1)} disabled={rowIndex === 0} />
      <IconButton icon="arrow-downward" label="下へ" onPress={() => lines.move(rowIndex, rowIndex + 1)} disabled={rowIndex === lines.fields.length - 1} />
      <IconButton icon="close" label="削除" onPress={() => lines.remove(rowIndex)} />
    </View>
  );
}

type EditableIngredient = RecipeDraft["ingredients"][number];

function IngredientNameInput({ ingredient, onChange }: { ingredient: EditableIngredient; onChange: (ingredient: EditableIngredient) => void }) {
  const accessToken = useAuth().accessToken!;
  // Loaded names come with their answer, so only typed ones are looked up.
  const [typedName, setTypedName] = useState("");
  const markAsRegistered = useEffectEvent(() => onChange({ ...ingredient, registered: true }));

  useEffect(() => {
    if (!typedName) return;
    let isCancelled = false;
    const lookupTimer = setTimeout(() => {
      recognizeIngredient(typedName, accessToken)
        .then(({ registered }) => {
          if (registered && !isCancelled) markAsRegistered();
        })
        .catch((error: unknown) => console.warn("材料名を調べられませんでした。", error));
    }, RECOGNITION_DELAY_MS);
    return () => {
      isCancelled = true;
      clearTimeout(lookupTimer);
    };
  }, [typedName, accessToken]);

  function changeName(name: string) {
    const isSameName = name.trim() === ingredient.name.trim();
    onChange({ ...ingredient, name, registered: isSameName && ingredient.registered });
    setTypedName(name.trim());
  }

  return (
    <InputBox
      style={styles.ingredientName}
      value={ingredient.name}
      onChangeText={changeName}
      placeholder="材料名"
      maxLength={MAX_NAME_LENGTH}
      trailing={ingredient.name.trim() ? <RegisteredNameMark isRegistered={ingredient.registered} /> : null}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  column: {
    flex: 1,
    gap: spacing.md,
  },
  thumbnailField: {
    width: 112,
  },
  stepText: {
    flex: 1,
  },
  stepImageField: {
    width: 96,
  },
  ingredientName: {
    flex: 3,
    width: 0,
  },
  ingredientAmount: {
    flex: 2,
    width: 0,
  },
  editableRow: {
    gap: spacing.xs,
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: (controlHeight.md - iconSize.md) / 2,
  },
  rowContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  rowControls: {
    flexDirection: "row",
  },
  cardRows: {
    gap: spacing.sm,
  },
});
