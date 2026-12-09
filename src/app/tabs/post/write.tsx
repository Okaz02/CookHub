import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { TextField } from "../../../components/ui/TextField";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { apiErrorMessage, type ErrorMessagesByHttpStatus } from "../../../lib/api";
import { firstSchemaIssueMessage, recipeSchema } from "../../../lib/form-schemas";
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
import { ImageField } from "../../../components/form/ImageField";
import { TagInput } from "../../../components/form/TagInput";
import { Button } from "../../../components/ui/Button";
import type { Member } from "../../../components/recipe/MemberAccess";
import { VisibilityPanel } from "../../../components/recipe-form/VisibilityPanel";
import { StepEditor } from "../../../components/recipe-form/StepEditor";
import { ServingsStepper } from "../../../components/form/ServingsStepper";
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

const SAVE_RECIPE_ERRORS: ErrorMessagesByHttpStatus = {
  403: "このレシピを編集する権限がありません。",
  400: (error) => `入力内容を確認してください。（${error.message}）`,
  default: "保存に失敗しました。",
};

export default function RecipeEditor() {
  const router = useRouter();
  const { id: recipeIdParam } = useLocalSearchParams<{ id?: string }>();
  const editingRecipeId = recipeIdParam ?? null;
  const { token, account } = useAuth();

  const [isLoading, setIsLoading] = useState(Boolean(editingRecipeId));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  // Set once saving was tried without a title, so the empty field is marked.
  const [isTitleMissing, setIsTitleMissing] = useState(false);
  const editorScrollRef = useRef<ScrollView>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [servings, setServings] = useState<number | null>(2);
  const [tools, setTools] = useState<string[]>([]);
  const [ingredients, setIngredients] = useState<IngredientDraft[]>([createEmptyIngredientDraft()]);
  const [steps, setSteps] = useState<StepDraft[]>([createEmptyStepDraft()]);
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [isOwner, setIsOwner] = useState(true);
  const [commitMessage, setCommitMessage] = useState("");
  const [knownNames, setKnownNames] = useState<Set<string>>(new Set());
  const [members, setMembers] = useState<Member[]>([]);
  const [savedMembers, setSavedMembers] = useState<Member[]>([]);

  // Fills the form from the saved recipe when the editor opens.
  const fillFormFromRecipe = useCallback((savedContent: RecipeContent) => {
    setTitle(savedContent.title);
    setDescription(savedContent.description ?? "");
    setThumbnail(savedContent.thumbnail);
    setServings(savedContent.servings || null);
    setTools(savedContent.tools);
    const draftLines = {
      ingredients: savedContent.ingredients.map((savedIngredient) => ({ key: nextDraftKey(), id: savedIngredient.id ?? null, name: savedIngredient.name, amount: savedAmountAsText(savedIngredient) })),
      steps: savedContent.steps.map((savedStep) => ({ key: nextDraftKey(), id: savedStep.id ?? null, body: savedStep.body, image_url: savedStep.image_url })),
    };
    setIngredients(draftLines.ingredients.length > 0 ? draftLines.ingredients : [createEmptyIngredientDraft()]);
    setSteps(draftLines.steps.length > 0 ? draftLines.steps : [createEmptyStepDraft()]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!editingRecipeId) return;
      let isCancelled = false;
      setIsLoading(true);
      fetchRecipeDetail(editingRecipeId, token)
        .then(({ data: recipe }) => {
          if (isCancelled) return;
          fillFormFromRecipe(recipe);
          setVisibility(recipe.visibility);
          setIsOwner(recipe.permissions.admin);
          if (recipe.permissions.admin) {
            fetchCollaborators(recipe.id, token!)
              .then((collaboratorsResponse) => {
                if (isCancelled) return;
                setMembers(collaboratorsResponse.data.collaborators);
                setSavedMembers(collaboratorsResponse.data.collaborators);
              })
              .catch(() => {});
          }
          setKnownNames(new Set(recipe.ingredients.filter((ingredient) => ingredient.food?.exact).map((ingredient) => ingredient.name)));
        })
        .catch(() => !isCancelled && setErrorMessage("レシピの読み込みに失敗しました。"))
        .finally(() => !isCancelled && setIsLoading(false));
      return () => {
        isCancelled = true;
      };
    }, [editingRecipeId, token, fillFormFromRecipe])
  );

  function rememberKnownNames(foundNames: string[]) {
    setKnownNames((previousNames) => (foundNames.every((name) => previousNames.has(name)) ? previousNames : new Set([...previousNames, ...foundNames])));
  }


  async function saveRecipe() {
    if (!token) {
      router.push("/login");
      return;
    }
    const titleProblem = firstSchemaIssueMessage(recipeSchema, { title });
    if (titleProblem) {
      setErrorMessage(titleProblem);
      if (!title.trim()) {
        setIsTitleMissing(true);
        editorScrollRef.current?.scrollTo({ y: 0, animated: true });
      }
      return;
    }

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

    setErrorMessage("");
    setIsSubmitting(true);
    try {
      const saveResponse = editingRecipeId ? await updateRecipe(editingRecipeId, recipeInput, token) : await createRecipe(recipeInput, token);
      if (isOwner) await syncCollaborators(saveResponse.data.id, savedMembers, members, token);
      router.replace(`/tabs/recipe/${saveResponse.data.id}`);
    } catch (error) {
      setErrorMessage(apiErrorMessage(error, SAVE_RECIPE_ERRORS));
    } finally {
      setIsSubmitting(false);
    }
  }

  const screenHeader = (
    <Stack.Screen
      options={{
        title: editingRecipeId ? "レシピを編集" : "レシピを書く",
      }}
    />
  );

  if (isLoading || !token) {
    return (
      <View style={styles.centered}>
        {screenHeader}
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {screenHeader}

      <ScrollView ref={editorScrollRef} style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.thumbnailRow}>
          <ImageField imageUrl={thumbnail} onChangeImageUrl={setThumbnail} token={token} label="写真を追加" width={112} />
          <View style={styles.thumbnailFields}>
            <View style={styles.field}>
              <Text style={styles.label}>
                タイトル <Text style={styles.required}>*</Text>
              </Text>
              <TextField
                hasError={isTitleMissing && !title.trim()}
                value={title}
                onChangeText={setTitle}
                placeholder="例: 我が家の煮込みハンバーグ"
              />
              {isTitleMissing && !title.trim() ? <Text style={styles.fieldError}>タイトルを入力してください。</Text> : null}
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>説明</Text>
              <TextField
                multiline
                value={description}
                onChangeText={setDescription}
                placeholder="このレシピのこだわりやポイント"
              />
            </View>
          </View>
        </View>

        <View style={styles.environment}>
          <Text style={styles.sectionTitle}>作る環境</Text>
          <Text style={styles.label}>何人分</Text>
          <ServingsStepper servings={servings} onChangeServings={setServings} isEditable buttonSize={36} />
          <Text style={styles.label}>器具</Text>
          <TagInput selectedTags={tools} onChangeTags={setTools} placeholder="IH、フライパン、電子レンジ など" />
        </View>

        <IngredientEditor
          ingredients={ingredients}
          onChangeIngredients={setIngredients}
          knownNames={knownNames}
          onFindKnownNames={rememberKnownNames}
        />

        <StepEditor steps={steps} onChangeSteps={setSteps} token={token} />

        <View style={styles.field}>
          <Text style={styles.label}>変更メモ</Text>
          <TextField
            value={commitMessage}
            onChangeText={setCommitMessage}
            placeholder="手順を修正"
          />
        </View>

        {isOwner ? (
          <VisibilityPanel
            owner={account}
            visibility={visibility}
            onChangeVisibility={setVisibility}
            members={members}
            onChangeMembers={setMembers}
          />
        ) : null}

      </ScrollView>

      {/* Next to the button, where the eye is when saving fails. */}
      <View style={styles.bottomBar}>
        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
        <Button label="保存する" size="large" onPress={saveRecipe} isLoading={isSubmitting} />
      </View>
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
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: 20,
    padding: 16,
    paddingBottom: 40,
  },
  errorText: {
    color: colors.error,
    textAlign: "center",
  },
  fieldError: {
    fontSize: 12,
    color: colors.error,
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.roastedBean,
  },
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
