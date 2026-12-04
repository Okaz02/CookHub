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
  clampServings,
  createRecipe,
  getCollaborators,
  getRecipe,
  moveItem,
  removeCollaborator,
  setCollaboratorRole,
  formatAmountValue,
  parseQuantity,
  updateRecipe,
  type RecipeId,
  type RecipeInput,
  type Visibility,
} from "../../../lib/api-recipe";
import { ImageField } from "../../../components/form/ImageField";
import { TagInput } from "../../../components/form/TagInput";
import { AmountInput, UnitPicker } from "../../../components/form/AmountInput";
import { IngredientNameInput, IngredientSuggestions } from "../../../components/form/IngredientInput";
import { RowControls } from "../../../components/ui/RowControls";
import { Button } from "../../../components/ui/Button";
import { IconButton } from "../../../components/ui/IconButton";
import { MemberAccess, type Member } from "../../../components/recipe/MemberAccess";
import { Chip } from "../../../components/ui/Chip";
import { checkRecipe, countChangedLines, issuesFor, type CheckIssue } from "../../../lib/recipe-check";

type IngredientDraft = { key: string; id: string | null; name: string; amount: string; unit: string };
type StepDraft = { key: string; id: string | null; body: string; image_url: string | null };

let draftKeySeed = 0;
function nextKey() {
  draftKeySeed += 1;
  return `draft-${draftKeySeed}`;
}

const emptyIngredient = (): IngredientDraft => ({ key: nextKey(), id: null, name: "", amount: "", unit: "" });
const emptyStep = (): StepDraft => ({ key: nextKey(), id: null, body: "", image_url: null });

// Lets a tap on a suggestion land before the blur hides the list.
const PICKER_BLUR_DELAY_MS = 200;

type Picker = { key: string; field: "name" | "unit" };

const sameIngredient = (a: IngredientDraft, b: IngredientDraft) =>
  a.name.trim() === b.name.trim() && a.amount.trim() === b.amount.trim() && a.unit === b.unit;
const sameStep = (a: StepDraft, b: StepDraft) => a.body.trim() === b.body.trim() && a.image_url === b.image_url;

function IssueNotes({ issues }: { issues: CheckIssue[] }) {
  if (issues.length === 0) return null;
  return (
    <View style={styles.issueNotes}>
      {issues.map((issue) => (
        <View key={issue.kind} style={styles.issueRow}>
          <MaterialIcons name="error-outline" size={14} color={colors.onSurfaceVariant} />
          <Text style={styles.issueText}>{issue.message}</Text>
        </View>
      ))}
    </View>
  );
}

function amountText(item: { amount: number | string | null; unit: string | null }): string {
  const value = parseQuantity(item.amount);
  return value === null ? "" : formatAmountValue(value, item.unit);
}

function ingredientAmount({ amount, unit }: IngredientDraft) {
  return { amount: parseQuantity(amount.normalize("NFKC").trim()), unit: unit || null };
}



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

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [servings, setServings] = useState("2");
  const [heatSources, setHeatSources] = useState<string[]>([]);
  const [tools, setTools] = useState<string[]>([]);
  const [ingredients, setIngredients] = useState<IngredientDraft[]>([emptyIngredient()]);
  const [steps, setSteps] = useState<StepDraft[]>([emptyStep()]);
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [isOwner, setIsOwner] = useState(true);
  const [commitMessage, setCommitMessage] = useState("");
  const [picker, setPicker] = useState<Picker | null>(null);
  const pickerBlurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [knownNames, setKnownNames] = useState<Set<string>>(new Set());
  const [members, setMembers] = useState<Member[]>([]);
  const [savedMembers, setSavedMembers] = useState<Member[]>([]);
  // The version as loaded, to tell how many lines this edit changes.
  const [loaded, setLoaded] = useState<{ ingredients: IngredientDraft[]; steps: StepDraft[] } | null>(null);
  const [focusedStep, setFocusedStep] = useState<string | null>(null);
  const stepSelection = useRef<Record<string, number>>({});
  const stepBlurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
          setServings(recipe.servings ? String(recipe.servings) : "");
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
            amount: amountText({ amount: item.amount, unit: item.unit ?? null }),
            unit: item.unit ?? "",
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

  function updateIngredient(key: string, patch: Partial<IngredientDraft>) {
    setIngredients((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function openPicker(key: string, field: Picker["field"]) {
    if (pickerBlurTimer.current) clearTimeout(pickerBlurTimer.current);
    setPicker({ key, field });
  }

  function closePicker() {
    pickerBlurTimer.current = setTimeout(() => setPicker(null), PICKER_BLUR_DELAY_MS);
  }

  function rememberKnownNames(names: string[]) {
    setKnownNames((prev) => (names.every((name) => prev.has(name)) ? prev : new Set([...prev, ...names])));
  }

  function updateStep(key: string, patch: Partial<StepDraft>) {
    setSteps((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function focusStep(key: string) {
    if (stepBlurTimer.current) clearTimeout(stepBlurTimer.current);
    setFocusedStep(key);
  }

  // Same delay as the pickers, so a tap on an ingredient chip lands before the chips hide.
  function blurStep() {
    stepBlurTimer.current = setTimeout(() => setFocusedStep(null), PICKER_BLUR_DELAY_MS);
  }

  function insertIngredientName(step: StepDraft, name: string) {
    if (stepBlurTimer.current) clearTimeout(stepBlurTimer.current);
    const at = Math.min(stepSelection.current[step.key] ?? step.body.length, step.body.length);
    stepSelection.current[step.key] = at + name.length;
    updateStep(step.key, { body: step.body.slice(0, at) + name + step.body.slice(at) });
  }

  const issues = useMemo(() => checkRecipe({ servings, ingredients, steps }), [servings, ingredients, steps]);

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
      return;
    }

    const input: RecipeInput = {
      title,
      description,
      thumbnail,
      servings: servings ? clampServings(Number(servings)) : null,
      heat_sources: heatSources,
      tools,
      ingredients: ingredients
        .filter((item) => item.name.trim())
        .map((item) => ({ id: item.id, name: item.name.trim(), ...ingredientAmount(item) })),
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

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

        <View style={styles.thumbnailRow}>
          <ImageField value={thumbnail} onChange={setThumbnail} token={token} label="写真を追加" width={112} />
          <View style={styles.thumbnailFields}>
            <View style={styles.field}>
              <Text style={styles.label}>
                タイトル <Text style={styles.required}>*</Text>
              </Text>
              <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="例: 我が家の煮込みハンバーグ" />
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
          <View style={styles.stepper}>
            <IconButton
              icon="remove"
              label="1人減らす"
              size={36}
              onPress={() => setServings((prev) => String(clampServings((Number(prev) || 1) - 1)))}
            />
            <TextInput
              style={styles.stepperInput}
              value={servings}
              onChangeText={(text) => setServings(text.replace(/[^0-9]/g, "").slice(0, 2))}
              keyboardType="number-pad"
            />
            <Text style={styles.stepperUnit}>人分</Text>
            <IconButton
              icon="add"
              label="1人増やす"
              size={36}
              onPress={() => setServings((prev) => String(clampServings((Number(prev) || 0) + 1)))}
            />
          </View>
          <Text style={styles.label}>熱源</Text>
          <TagInput kind="heat" selected={heatSources} onChange={setHeatSources} placeholder="熱源を入力" />
          <Text style={styles.label}>調理器具</Text>
          <TagInput kind="tool" selected={tools} onChange={setTools} placeholder="調理器具を入力" />
        </View>

        <View style={styles.field}>
          <Text style={styles.sectionTitle}>材料</Text>
          <Text style={styles.hint}>
            印の付いた材料は、gと大さじの換算や塩分・糖質の計算に使われます。
          </Text>
          {ingredients.map((item, index) => (
            <View key={item.key} style={styles.ingredient}>
              <View style={styles.ingredientRow}>
                <IngredientNameInput
                  style={styles.ingredientName}
                  value={item.name}
                  registered={knownNames.has(item.name.trim())}
                  active={picker?.key === item.key && picker.field === "name"}
                  onChangeText={(text) => updateIngredient(item.key, { name: text })}
                  onFocus={() => openPicker(item.key, "name")}
                  onBlur={closePicker}
                />
                <AmountInput
                  style={styles.ingredientAmount}
                  amount={item.amount}
                  unit={item.unit}
                  active={picker?.key === item.key && picker.field === "unit"}
                  onChangeAmount={(amount) => updateIngredient(item.key, { amount })}
                  onFocus={() => openPicker(item.key, "unit")}
                  onBlur={closePicker}
                />
                <RowControls
                  index={index}
                  count={ingredients.length}
                  onMove={(offset) => setIngredients((prev) => moveItem(prev, index, offset))}
                  onRemove={() => setIngredients((prev) => (prev.length > 1 ? prev.filter((row) => row.key !== item.key) : [emptyIngredient()]))}
                />
              </View>
              <IssueNotes issues={issuesFor(issues, "ingredients", index)} />
              {picker?.key === item.key && picker.field === "name" ? (
                <IngredientSuggestions
                  name={item.name}
                  registeredNames={knownNames}
                  onLoad={rememberKnownNames}
                  onPick={(name) => {
                    updateIngredient(item.key, { name });
                    setPicker(null);
                  }}
                />
              ) : null}
              {picker?.key === item.key && picker.field === "unit" ? (
                <UnitPicker
                  selected={item.unit}
                  onSelect={(unit) => {
                    updateIngredient(item.key, { unit });
                    setPicker(null);
                  }}
                />
              ) : null}
            </View>
          ))}
          <Button label="材料を追加" icon="add" variant="dashed" onPress={() => setIngredients((prev) => [...prev, emptyIngredient()])} />
        </View>

        <View style={styles.field}>
          <Text style={styles.sectionTitle}>作り方</Text>
          {steps.map((step, index) => (
            <View key={step.key} style={styles.stepCard}>
              <View style={styles.stepHeader}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{index + 1}</Text>
                </View>
                <RowControls
                  index={index}
                  count={steps.length}
                  onMove={(offset) => setSteps((prev) => moveItem(prev, index, offset))}
                  onRemove={() => setSteps((prev) => (prev.length > 1 ? prev.filter((row) => row.key !== step.key) : [emptyStep()]))}
                />
              </View>
              <View style={styles.stepBody}>
                <TextInput
                  style={[styles.input, styles.multiline, styles.stepText]}
                  multiline
                  value={step.body}
                  onChangeText={(text) => updateStep(step.key, { body: text })}
                  onFocus={() => focusStep(step.key)}
                  onBlur={blurStep}
                  onSelectionChange={(event) => {
                    stepSelection.current[step.key] = event.nativeEvent.selection.end;
                  }}
                  placeholder="手順を入力"
                />
                <ImageField
                  value={step.image_url}
                  onChange={(url) => updateStep(step.key, { image_url: url })}
                  token={token}
                  label="写真"
                  width={88}
                />
              </View>
              {focusedStep === step.key && ingredientNames.length > 0 ? (
                <View style={styles.ingredientChips}>
                  {ingredientNames.map((name) => (
                    <Chip key={name} label={name} onPress={() => insertIngredientName(step, name)} />
                  ))}
                </View>
              ) : null}
              <IssueNotes issues={issuesFor(issues, "steps", index)} />
            </View>
          ))}
          <Button label="手順を追加" icon="add" variant="dashed" onPress={() => setSteps((prev) => [...prev, emptyStep()])} />
        </View>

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

      <View style={styles.bottomBar}>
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
  issueNotes: {
    gap: 2,
    marginTop: 4,
  },
  issueRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 4,
  },
  issueText: {
    flex: 1,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  ingredientChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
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
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepperInput: {
    width: 52,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    textAlign: "center",
    color: colors.onSurface,
  },
  stepperUnit: {
    fontSize: 13,
    color: colors.onSurface,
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
  ingredient: {
    gap: 6,
  },
  ingredientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ingredientName: {
    flex: 3,
    width: 0,
  },
  ingredientAmount: {
    flex: 2,
    width: 0,
  },
  stepCard: {
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  stepBody: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  stepText: {
    flex: 1,
  },
  stepHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    backgroundColor: colors.surface,
  },
});
