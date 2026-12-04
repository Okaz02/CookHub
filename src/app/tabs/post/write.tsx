import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { apiErrorMessage, type ErrorMessages } from "../../../lib/api";
import { formProblem, recipeForm } from "../../../lib/forms";
import {
  addCollaborator,
  createRecipe,
  getCollaborators,
  getRecipe,
  removeCollaborator,
  setCollaboratorRole,
  updateRecipe,
  type RecipeId,
  type RecipeInput,
  type Visibility,
} from "../../../lib/api-recipe";
import { ImageField } from "../../../components/form/ImageField";
import { TagInput } from "../../../components/form/TagInput";
import { Button } from "../../../components/ui/Button";
import { IconButton } from "../../../components/ui/IconButton";
import { MemberAccess, type Member } from "../../../components/recipe/MemberAccess";
import { checkRecipe, countChangedLines } from "../../../lib/recipe-check";
import { StepEditor } from "../../../components/recipe-form/StepEditor";
import { ServingsStepper } from "../../../components/form/ServingsStepper";
import { IngredientEditor } from "../../../components/recipe-form/IngredientEditor";
import { IssueNotes } from "../../../components/form/IssueNotes";
import { parseAmountText } from "../../../lib/units";
import {
  amountText,
  emptyIngredient,
  emptyStep,
  nextKey,
  sameIngredient,
  sameStep,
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
  const [heatSources, setHeatSources] = useState<string[]>([]);
  const [tools, setTools] = useState<string[]>([]);
  const [ingredients, setIngredients] = useState<IngredientDraft[]>([emptyIngredient()]);
  const [steps, setSteps] = useState<StepDraft[]>([emptyStep()]);
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [isOwner, setIsOwner] = useState(true);
  const [commitMessage, setCommitMessage] = useState("");
  const [knownNames, setKnownNames] = useState<Set<string>>(new Set());
  const [members, setMembers] = useState<Member[]>([]);
  const [savedMembers, setSavedMembers] = useState<Member[]>([]);
  // The version as loaded, to tell how many lines this edit changes.
  const [loaded, setLoaded] = useState<{ ingredients: IngredientDraft[]; steps: StepDraft[] } | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!editingRecipeId) return;
      let cancelled = false;
      setIsLoading(true);
      getRecipe(editingRecipeId, token)
        .then(({ data: recipe }) => {
          if (cancelled) return;
          setTitle(recipe.title);
          setDescription(recipe.description ?? "");
          setThumbnail(recipe.thumbnail);
          setServings(recipe.servings || null);
          setHeatSources(recipe.heat_sources);
          setTools(recipe.tools);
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
          const loadedIngredients = recipe.ingredients.map((item) => ({
            key: nextKey(),
            id: item.id ?? null,
            name: item.name,
            amount: amountText(item),
          }));
          const loadedSteps = recipe.steps.map((item) => ({
            key: nextKey(),
            id: item.id ?? null,
            body: item.body,
            image_url: item.image_url,
          }));
          setLoaded({ ingredients: loadedIngredients, steps: loadedSteps });
          setIngredients(loadedIngredients.length > 0 ? loadedIngredients : [emptyIngredient()]);
          setSteps(loadedSteps.length > 0 ? loadedSteps : [emptyStep()]);
        })
        .catch(() => !cancelled && setErrorMessage("レシピの読み込みに失敗しました。"))
        .finally(() => !cancelled && setIsLoading(false));
      return () => {
        cancelled = true;
      };
    }, [editingRecipeId, token])
  );

  function rememberKnownNames(names: string[]) {
    setKnownNames((prev) => (names.every((name) => prev.has(name)) ? prev : new Set([...prev, ...names])));
  }

  const issues = useMemo(() => checkRecipe({ servings: servings === null ? "" : String(servings), ingredients, steps }), [servings, ingredients, steps]);

  const changedLines = useMemo(() => {
    if (!loaded) return 0;
    return (
      countChangedLines(loaded.ingredients, ingredients.filter((item) => item.name.trim()), sameIngredient) +
      countChangedLines(loaded.steps, steps.filter((item) => item.body.trim()), sameStep)
    );
  }, [loaded, ingredients, steps]);

  const ingredientNames = useMemo(
    () => [...new Set(ingredients.map((item) => item.name.trim()).filter(Boolean))],
    [ingredients]
  );

  async function syncMembers(recipeId: RecipeId, authToken: string) {
    const find = (list: Member[], member: Member) => list.find((item) => item.user_id === member.user_id);
    await Promise.allSettled([
      ...members.map((member) => {
        const saved = find(savedMembers, member);
        if (!saved) return addCollaborator(recipeId, member.username, member.role, authToken);
        if (saved.role !== member.role) return setCollaboratorRole(recipeId, member.user_id, member.role, authToken);
        return null;
      }),
      ...savedMembers
        .filter((member) => !find(members, member))
        .map((member) => removeCollaborator(recipeId, member.user_id, authToken)),
    ]);
  }

  async function handleSubmit() {
    if (!token) {
      router.push("/login");
      return;
    }
    const problem = formProblem(recipeForm, { title, ingredients: ingredients.filter((item) => item.name.trim()) });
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
      heat_sources: heatSources,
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
      if (isOwner) await syncMembers(res.data.id, token);
      router.replace(`/tabs/recipe/${res.data.id}`);
    } catch (error) {
      setErrorMessage(apiErrorMessage(error, SAVE_ERRORS));
    } finally {
      setIsSubmitting(false);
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
          <Text style={styles.label}>熱源</Text>
          <TagInput kind="heat" selected={heatSources} onChange={setHeatSources} placeholder="熱源を入力" />
          <Text style={styles.label}>調理器具</Text>
          <TagInput kind="tool" selected={tools} onChange={setTools} placeholder="調理器具を入力" />
        </View>

        <IngredientEditor
          ingredients={ingredients}
          onChange={setIngredients}
          issues={issues}
          knownNames={knownNames}
          onKnownNames={rememberKnownNames}
        />

        <StepEditor steps={steps} onChange={setSteps} ingredientNames={ingredientNames} issues={issues} token={token} />

        {issues.length > 0 ? (
          <View style={styles.checkSummary}>
            <Text style={styles.label}>読み直しチェック（{issues.length}件）</Text>
            <Text style={styles.hint}>作る人が迷いそうな箇所です。直さずに保存することもできます。</Text>
            <IssueNotes issues={issues.filter((issue) => issue.target === null)} />
          </View>
        ) : null}

        <View style={styles.field}>
          <Text style={styles.label}>変更メモ</Text>
          <TextInput
            style={styles.input}
            value={commitMessage}
            onChangeText={setCommitMessage}
            placeholder={editingRecipeId ? "例: 砂糖を減らした → 甘さがちょうどよくなった" : "例: はじめて投稿"}
          />
          {editingRecipeId ? (
            <Text style={styles.hint}>
              {changedLines >= 2
                ? `${changedLines}か所が同時に変わっています。試作なら1か所ずつ変えると、どれが効いたか分かります。`
                : "何を変えて、作ってみてどうだったかを書いておくと、次の試作で役立ちます。"}
            </Text>
          ) : null}
        </View>

        {isOwner ? (
          <View style={styles.visibility}>
            <View style={styles.visibilityRow}>
              <MaterialIcons name={visibility === "public" ? "public" : "lock"} size={20} color={colors.mutedForest} />
              <View style={styles.visibilityText}>
                <Text style={styles.label}>{visibility === "public" ? "公開" : "非公開"}</Text>
                <Text style={styles.hint}>
                  {visibility === "public" ? "だれでも見られます。" : "自分と、ここにいる人だけが見られます。"}
                </Text>
              </View>
              <Switch value={visibility === "public"} onValueChange={(on) => setVisibility(on ? "public" : "private")} />
            </View>
            <MemberAccess
              owner={account}
              members={members}
              visibility={visibility}
              currentUserId={account?.user_id ?? null}
              canManage
              onAdd={(user, role) => setMembers((prev) => [...prev, { ...user, avatar_url: user.avatar_url ?? null, role }])}
              onChangeRole={(member, role) =>
                setMembers((prev) => prev.map((item) => (item.user_id === member.user_id ? { ...item, role } : item)))
              }
              onRemove={(member) => setMembers((prev) => prev.filter((item) => item.user_id !== member.user_id))}
            />
          </View>
        ) : null}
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
  checkSummary: {
    gap: 4,
  },
  hint: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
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
  visibility: {
    gap: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  visibilityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  visibilityText: {
    flex: 1,
    gap: 2,
  },
  bottomBar: {
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    backgroundColor: colors.surface,
  },
});
