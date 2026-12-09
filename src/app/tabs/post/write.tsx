import { useCallback, useRef, useState, type SetStateAction } from "react";
import { toast } from "sonner-native";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { FormScope } from "../../../components/form/FormScope";
import { FormTextField } from "../../../components/form/FormTextField";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { colors, textStyles } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { errorReason } from "../../../lib/api";
import { recipeSchema } from "../../../lib/form-schemas";
import { notifyFirstFormError } from "../../../lib/form-validation";
import { useCurrentFormValue, useValidatedForm, type FormErrors } from "../../../hooks/useValidatedForm";
import {
  createRecipe,
  fetchCollaborators,
  fetchRecipeDetail,
  syncCollaborators,
  updateRecipe,
  type RecipeContent,
  type RecipeInput,
  type Visibility,
} from "../../../lib/api-recipe";
import { FormImageField } from "../../../components/form/FormImageField";
import { FormTagInput } from "../../../components/form/FormTagInput";
import { Button } from "../../../components/ui/Button";
import type { Member } from "../../../components/recipe/MemberList";
import { VisibilityPanel } from "../../../components/recipe-form/VisibilityPanel";
import { StepEditor } from "../../../components/recipe-form/StepEditor";
import { FormServingsStepper } from "../../../components/form/FormServingsStepper";
import { IngredientEditor } from "../../../components/recipe-form/IngredientEditor";
import { parseAmountText } from "../../../lib/units";

import {
  savedAmountAsText,
  createEmptyIngredientDraft,
  createEmptyStepDraft,
  nextDraftKey,
  type IngredientDraft,
  type StepDraft,
} from "../../../lib/recipe-draft";
import { LoadingOrErrorScreen } from "../../../components/ui/LoadingOrErrorScreen";

type RecipeFormValues = {
  title: string;
  description: string;
  thumbnail: string | null;
  servings: number | null;
  tools: string[];
  ingredients: IngredientDraft[];
  steps: StepDraft[];
  commitMessage: string;
  visibility: Visibility;
  members: Member[];
};

// A function, not a constant, so every new recipe starts with fresh draft-line keys.
function createEmptyRecipeFormValues(): RecipeFormValues {
  return {
    title: "",
    description: "",
    thumbnail: null,
    servings: 2,
    tools: [],
    ingredients: [createEmptyIngredientDraft()],
    steps: [createEmptyStepDraft()],
    commitMessage: "",
    visibility: "public",
    members: [],
  };
}

function applyListUpdate<Item>(listUpdate: SetStateAction<Item[]>, latestList: Item[]): Item[] {
  return typeof listUpdate === "function" ? listUpdate(latestList) : listUpdate;
}

// The saved recipe as form values; the members arrive separately, from the collaborators request.
function recipeFormValuesFrom(savedRecipe: RecipeContent & { visibility: Visibility }): RecipeFormValues {
  const ingredientDrafts = savedRecipe.ingredients.map((savedIngredient) => ({ key: nextDraftKey(), id: savedIngredient.id ?? null, name: savedIngredient.name, amount: savedAmountAsText(savedIngredient) }));
  const stepDrafts = savedRecipe.steps.map((savedStep) => ({ key: nextDraftKey(), id: savedStep.id ?? null, body: savedStep.body, image_url: savedStep.image_url }));
  return {
    ...createEmptyRecipeFormValues(),
    title: savedRecipe.title,
    description: savedRecipe.description ?? "",
    thumbnail: savedRecipe.thumbnail,
    servings: savedRecipe.servings || null,
    tools: savedRecipe.tools,
    ingredients: ingredientDrafts.length > 0 ? ingredientDrafts : [createEmptyIngredientDraft()],
    steps: stepDrafts.length > 0 ? stepDrafts : [createEmptyStepDraft()],
    visibility: savedRecipe.visibility,
  };
}

export default function RecipeEditor() {
  const router = useRouter();
  const { id: recipeIdParam } = useLocalSearchParams<{ id?: string }>();
  const editingRecipeId = recipeIdParam ?? null;
  const { accessToken, account } = useAuth();

  const [isLoading, setIsLoading] = useState(Boolean(editingRecipeId));
  // Kept so a failed load never opens an empty form that would overwrite the recipe on save.
  const [loadError, setLoadError] = useState<unknown>(null);
  const [isOwner, setIsOwner] = useState(true);
  const [registeredNames, setRegisteredNames] = useState<Set<string>>(new Set());
  const [savedMembers, setSavedMembers] = useState<Member[]>([]);
  const editorScrollRef = useRef<ScrollView>(null);

  const recipeForm = useValidatedForm<RecipeFormValues>(recipeSchema, createEmptyRecipeFormValues());
  const { reset, getValues, setValue } = recipeForm;
  const ingredients = useCurrentFormValue(recipeForm, "ingredients");
  const steps = useCurrentFormValue(recipeForm, "steps");
  const members = useCurrentFormValue(recipeForm, "members");
  const visibility = useCurrentFormValue(recipeForm, "visibility");
  const changeVisibility = (nextVisibility: Visibility) => setValue("visibility", nextVisibility, { shouldDirty: true });

  // The list editors pass updates as functions of the latest list: a step photo can finish
  // uploading after more typing, and must not bring back the list from before it.
  const updateIngredients = (listUpdate: SetStateAction<IngredientDraft[]>) => setValue("ingredients", applyListUpdate(listUpdate, getValues("ingredients")), { shouldDirty: true });
  const updateSteps = (listUpdate: SetStateAction<StepDraft[]>) => setValue("steps", applyListUpdate(listUpdate, getValues("steps")), { shouldDirty: true });
  const updateMembers = (listUpdate: SetStateAction<Member[]>) => setValue("members", applyListUpdate(listUpdate, getValues("members")), { shouldDirty: true });

  useFocusEffect(
    useCallback(() => {
      if (!editingRecipeId) return;
      let isCancelled = false;
      setIsLoading(true);
      setLoadError(null);
      fetchRecipeDetail(editingRecipeId, accessToken)
        .then(({ data: recipe }) => {
          if (isCancelled) return;
          reset(recipeFormValuesFrom(recipe));
          setIsOwner(recipe.permissions.admin);
          if (recipe.permissions.admin) {
            fetchCollaborators(recipe.id, accessToken!)
              .then((collaboratorsResponse) => {
                if (isCancelled) return;
                setValue("members", collaboratorsResponse.data.collaborators);
                setSavedMembers(collaboratorsResponse.data.collaborators);
              })
              .catch(() => {});
          }
          setRegisteredNames(new Set(recipe.ingredients.filter((ingredient) => ingredient.food?.exact).map((ingredient) => ingredient.name)));
        })
        .catch((error: unknown) => !isCancelled && setLoadError(error))
        .finally(() => !isCancelled && setIsLoading(false));
      return () => {
        isCancelled = true;
      };
    }, [editingRecipeId, accessToken, reset, setValue])
  );

  function rememberRegisteredNames(foundNames: string[]) {
    setRegisteredNames((previousNames) => (foundNames.every((name) => previousNames.has(name)) ? previousNames : new Set([...previousNames, ...foundNames])));
  }


  async function saveRecipe(recipeFormValues: RecipeFormValues) {
    if (!accessToken) {
      router.push("/login");
      return;
    }
    const { title, description, thumbnail, servings, tools, ingredients, steps, commitMessage, visibility, members } = recipeFormValues;
    const recipeInput: RecipeInput = {
      title,
      description,
      thumbnail,
      servings,
      tools,
      ingredients: ingredients
        .filter((ingredientDraft) => ingredientDraft.name.trim())
        .map((ingredientDraft) => ({ id: ingredientDraft.id, name: ingredientDraft.name.trim(), ...parseAmountText(ingredientDraft.amount) })),
      steps: steps
        .filter((stepDraft) => stepDraft.body.trim())
        .map(({ id, body, image_url }) => ({ id, body, image_url })),
      commit_message: commitMessage || undefined,
      ...(isOwner ? { visibility } : {}),
    };

    try {
      const saveResponse = editingRecipeId ? await updateRecipe(editingRecipeId, recipeInput, accessToken) : await createRecipe(recipeInput, accessToken);
      if (isOwner) await syncCollaborators(saveResponse.data.id, savedMembers, members, accessToken);
      router.replace(`/tabs/recipe/${saveResponse.data.id}`);
    } catch (error) {
      toast.error("レシピを保存できませんでした。", { description: errorReason(error) });
    }
  }

  function showRecipeFormErrors(recipeFormErrors: FormErrors<RecipeFormValues>) {
    notifyFirstFormError(recipeFormErrors);
    // The title is at the top, out of sight once the editor is scrolled down.
    if (recipeFormErrors.title) editorScrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  // Built on press rather than during render, as showRecipeFormErrors uses the scroll view's ref.
  function submitRecipe() {
    return recipeForm.submitWith(saveRecipe, showRecipeFormErrors)();
  }

  const screenHeader = (
    <Stack.Screen
      options={{
        title: editingRecipeId ? "レシピを編集" : "レシピを書く",
      }}
    />
  );

  if (isLoading || !accessToken || loadError) {
    return (
      <LoadingOrErrorScreen errorMessage={loadError ? "レシピを読み込めませんでした。" : undefined} errorDetail={errorReason(loadError)}>
        {screenHeader}
      </LoadingOrErrorScreen>
    );
  }

  return (
    <View style={styles.screen}>
      {screenHeader}

      <FormScope form={recipeForm}>
        <ScrollView ref={editorScrollRef} style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.thumbnailRow}>
            <FormImageField name="thumbnail" accessToken={accessToken} label="写真を追加" width={112} />
            <View style={styles.thumbnailFields}>
              <View style={styles.field}>
                <Text style={styles.label}>
                  タイトル <Text style={styles.required}>*</Text>
                </Text>
                <FormTextField name="title" placeholder="例: 我が家の煮込みハンバーグ" />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>説明</Text>
                <FormTextField name="description" multiline placeholder="このレシピのこだわりやポイント" />
              </View>
            </View>
          </View>

          <View style={styles.environment}>
            <Text style={styles.sectionTitle}>作る環境</Text>
            <Text style={styles.label}>何人分</Text>
            <FormServingsStepper name="servings" isEditable buttonSize={36} />
            <Text style={styles.label}>器具</Text>
            <FormTagInput name="tools" placeholder="IH、フライパン、電子レンジ など" />
          </View>

          <IngredientEditor
            ingredients={ingredients}
            onChangeIngredients={updateIngredients}
            registeredNames={registeredNames}
            onFindRegisteredNames={rememberRegisteredNames}
          />

          <StepEditor steps={steps} onChangeSteps={updateSteps} accessToken={accessToken} />

          <View style={styles.field}>
            <Text style={styles.label}>変更メモ</Text>
            <FormTextField name="commitMessage" placeholder="手順を修正" />
          </View>

          {isOwner ? (
            <VisibilityPanel
              owner={account}
              visibility={visibility}
              onChangeVisibility={changeVisibility}
              members={members}
              onChangeMembers={updateMembers}
            />
          ) : null}

        </ScrollView>
      </FormScope>

      <View style={styles.bottomBar}>
        <Button label="保存する" size="large" onPress={submitRecipe} isLoading={recipeForm.isSubmitting} />
      </View>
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
    gap: 20,
    padding: 16,
    paddingBottom: 40,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  required: {
    color: colors.error,
  },
  sectionTitle: textStyles.panelTitle,
  environment: {
    gap: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  thumbnailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  thumbnailFields: {
    flex: 1,
    gap: 12,
  },
  bottomBar: {
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    backgroundColor: colors.surface,
  },
});
