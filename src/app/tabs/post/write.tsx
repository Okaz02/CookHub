import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { apiErrorMessage, type ErrorMessages } from "../../../lib/api";
import { confirmAction } from "../../../lib/confirm";
import { formProblem, recipeForm } from "../../../lib/forms";
import {
  createRecipe,
  deleteRecipe,
  getCollaborators,
  getRecipe,
  syncCollaborators,
  updateRecipe,
  type RecipeContent,
  type RecipeInput,
  type Visibility,
} from "../../../lib/api-recipe";
import { ImageField } from "../../../components/form/ImageField";
import { TagInput } from "../../../components/form/TagInput";
import { Button } from "../../../components/ui/Button";
import { IconButton } from "../../../components/ui/IconButton";
import type { Member } from "../../../components/recipe/MemberAccess";
import { VisibilityPanel } from "../../../components/recipe-form/VisibilityPanel";
import { StepEditor } from "../../../components/recipe-form/StepEditor";
import { VersionPicker } from "../../../components/recipe-form/VersionPicker";
import { ServingsStepper } from "../../../components/form/ServingsStepper";
import { IngredientEditor } from "../../../components/recipe-form/IngredientEditor";
import { parseAmountText } from "../../../lib/units";
import {
  amountText,
  emptyIngredient,
  emptyStep,
  nextKey,
  type IngredientDraft,
  type StepDraft,
} from "../../../lib/recipe-draft";

const SAVE_ERRORS: ErrorMessages = {
  403: "このレシピを編集する権限がありません。",
  400: (error) => `入力内容を確認してください。（${error.message}）`,
  default: "保存に失敗しました。",
};

export default function Write() {
  const router = useRouter();
  const { id: recipeIdParam } = useLocalSearchParams<{ id?: string }>();
  const editingRecipeId = recipeIdParam ?? null;
  const { token, account } = useAuth();

  const [isLoading, setIsLoading] = useState(Boolean(editingRecipeId));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  // Set once saving was tried without a title, so the empty field is marked.
  const [titleMissing, setTitleMissing] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [servings, setServings] = useState<number | null>(2);
  const [tools, setTools] = useState<string[]>([]);
  const [ingredients, setIngredients] = useState<IngredientDraft[]>([emptyIngredient()]);
  const [steps, setSteps] = useState<StepDraft[]>([emptyStep()]);
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [isOwner, setIsOwner] = useState(true);
  const [commitMessage, setCommitMessage] = useState("");
  const [knownNames, setKnownNames] = useState<Set<string>>(new Set());
  const [members, setMembers] = useState<Member[]>([]);
  const [savedMembers, setSavedMembers] = useState<Member[]>([]);

  // Fills the form from a saved version: the latest when the editor opens, or an earlier one picked below.
  const applyContent = useCallback((content: RecipeContent) => {
    setTitle(content.title);
    setDescription(content.description ?? "");
    setThumbnail(content.thumbnail);
    setServings(content.servings || null);
    setTools(content.tools);
    const lines = {
      ingredients: content.ingredients.map((item) => ({ key: nextKey(), id: item.id ?? null, name: item.name, amount: amountText(item) })),
      steps: content.steps.map((item) => ({ key: nextKey(), id: item.id ?? null, body: item.body, image_url: item.image_url })),
    };
    setIngredients(lines.ingredients.length > 0 ? lines.ingredients : [emptyIngredient()]);
    setSteps(lines.steps.length > 0 ? lines.steps : [emptyStep()]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!editingRecipeId) return;
      let cancelled = false;
      setIsLoading(true);
      getRecipe(editingRecipeId, token)
        .then(({ data: recipe }) => {
          if (cancelled) return;
          applyContent(recipe);
          setVisibility(recipe.visibility);
          setIsOwner(recipe.permissions.admin);
          if (recipe.permissions.admin) {
            getCollaborators(recipe.id, token!)
              .then((res) => {
                if (cancelled) return;
                setMembers(res.data.collaborators);
                setSavedMembers(res.data.collaborators);
              })
              .catch(() => {});
          }
          setKnownNames(new Set(recipe.ingredients.filter((item) => item.food?.exact).map((item) => item.name)));
        })
        .catch(() => !cancelled && setErrorMessage("レシピの読み込みに失敗しました。"))
        .finally(() => !cancelled && setIsLoading(false));
      return () => {
        cancelled = true;
      };
    }, [editingRecipeId, token, applyContent])
  );

  function rememberKnownNames(names: string[]) {
    setKnownNames((prev) => (names.every((name) => prev.has(name)) ? prev : new Set([...prev, ...names])));
  }

  const ingredientNames = useMemo(
    () => [...new Set(ingredients.map((item) => item.name.trim()).filter(Boolean))],
    [ingredients]
  );

  async function handleSubmit() {
    if (!token) {
      router.push("/login");
      return;
    }
    const problem = formProblem(recipeForm, { title });
    if (problem) {
      setErrorMessage(problem);
      if (!title.trim()) {
        setTitleMissing(true);
        scrollRef.current?.scrollTo({ y: 0, animated: true });
      }
      return;
    }

    const input: RecipeInput = {
      title,
      description,
      thumbnail,
      servings,
      tools,
      ingredients: ingredients
        .filter((item) => item.name.trim())
        .map((item) => ({ id: item.id, name: item.name.trim(), ...parseAmountText(item.amount) })),
      steps: steps
        .filter((item) => item.body.trim())
        .map(({ id, body, image_url }) => ({ id, body, image_url })),
      commit_message: commitMessage || undefined,
      ...(isOwner ? { visibility } : {}),
    };

    setErrorMessage("");
    setIsSubmitting(true);
    try {
      const res = editingRecipeId ? await updateRecipe(editingRecipeId, input, token) : await createRecipe(input, token);
      if (isOwner) await syncCollaborators(res.data.id, savedMembers, members, token);
      router.replace(`/tabs/recipe/${res.data.id}`);
    } catch (error) {
      setErrorMessage(apiErrorMessage(error, SAVE_ERRORS));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!token || !editingRecipeId) return;
    if (!(await confirmAction("レシピを削除しますか？", "この操作は取り消せません。", "削除する"))) return;
    try {
      await deleteRecipe(editingRecipeId, token);
      router.replace("/tabs/post");
    } catch {
      setErrorMessage("削除に失敗しました。");
    }
  }

  const header = (
    <Stack.Screen
      options={{
        title: editingRecipeId ? "レシピを編集" : "レシピを書く",
        headerBackVisible: false,
        headerLeft: () => (
          <IconButton
              icon="close"
              label="閉じる"
              variant="plain"
              color={colors.roastedBean}
              style={styles.closeButton}
              onPress={() => router.back()}
            />
        ),
      }}
    />
  );

  if (isLoading || !token) {
    return (
      <View style={styles.centered}>
        {header}
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {header}

      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.thumbnailRow}>
          <ImageField value={thumbnail} onChange={setThumbnail} token={token} label="写真を追加" width={112} />
          <View style={styles.thumbnailFields}>
            <View style={styles.field}>
              <Text style={styles.label}>
                タイトル <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, titleMissing && !title.trim() && styles.inputError]}
                value={title}
                onChangeText={setTitle}
                placeholder="例: 我が家の煮込みハンバーグ"
              />
              {titleMissing && !title.trim() ? <Text style={styles.fieldError}>タイトルを入力してください。</Text> : null}
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>説明</Text>
              <TextInput
                style={[styles.input, styles.multiline]}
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
          <ServingsStepper value={servings} onChange={setServings} editable size={36} />
          <Text style={styles.label}>器具</Text>
          <TagInput selected={tools} onChange={setTools} placeholder="IH、フライパン、電子レンジ など" />
        </View>

        <IngredientEditor
          ingredients={ingredients}
          onChange={setIngredients}
          knownNames={knownNames}
          onKnownNames={rememberKnownNames}
        />

        <StepEditor steps={steps} onChange={setSteps} ingredientNames={ingredientNames} token={token} />

        {editingRecipeId ? (
          <VersionPicker
            recipeId={editingRecipeId}
            token={token}
            onLoad={(content, commit) => {
              applyContent(content);
              setCommitMessage((prev) => prev || `「${commit.message}」の版から直す`);
            }}
          />
        ) : null}

        <View style={styles.field}>
          <Text style={styles.label}>変更メモ</Text>
          <TextInput
            style={styles.input}
            value={commitMessage}
            onChangeText={setCommitMessage}
            placeholder={editingRecipeId ? "例: 砂糖を減らした → 甘さがちょうどよくなった" : "例: はじめて投稿"}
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

        {/* Out of the way at the end of the form, where it is not pressed by accident. */}
        {isOwner && editingRecipeId ? <Button label="このレシピを削除" variant="danger" onPress={handleDelete} /> : null}
      </ScrollView>

      {/* Next to the button, where the eye is when saving fails. */}
      <View style={styles.bottomBar}>
        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
        <Button label="保存する" size="large" onPress={handleSubmit} loading={isSubmitting} />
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
  closeButton: {
    marginHorizontal: 12,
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
  inputError: {
    borderColor: colors.error,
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
