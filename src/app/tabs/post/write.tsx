import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { ApiError } from "../../../lib/api";
import {
  addCollaborator,
  clampServings,
  createRecipe,
  getCollaborators,
  getRecipe,
  HEAT_PRESETS,
  moveItem,
  removeCollaborator,
  setCollaboratorRole,
  TOOL_PRESETS,
  UNITS,
  updateRecipe,
  type RecipeInput,
  type Visibility,
} from "../../../lib/api-recipe";
import { ImageField } from "../../../components/ImageField";
import { TagInput } from "../../../components/TagInput";
import { MemberAccess, type Member } from "../../../components/MemberAccess";

type IngredientDraft = { key: string; id: string | null; name: string; amount: string; unit: string };
type StepDraft = { key: string; id: string | null; body: string; image_url: string | null };

let draftKeySeed = 0;
function nextKey() {
  draftKeySeed += 1;
  return `draft-${draftKeySeed}`;
}

const emptyIngredient = (): IngredientDraft => ({ key: nextKey(), id: null, name: "", amount: "", unit: "" });
const emptyStep = (): StepDraft => ({ key: nextKey(), id: null, body: "", image_url: null });

// Lets a tap on a unit suggestion land before the blur hides them.
const UNIT_BLUR_DELAY_MS = 200;

function unitSuggestions(typed: string): string[] {
  const text = typed.trim();
  return UNITS.map((unit) => unit.name).filter((name) => name !== text && name.includes(text));
}


function saveErrorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 403) return "このレシピを編集する権限がありません。";
  if (error instanceof ApiError && error.status === 400) return `入力内容を確認してください。（${error.message}）`;
  return "保存に失敗しました。";
}

function RowControls({ index, count, onMove, onRemove }: {
  index: number;
  count: number;
  onMove: (offset: number) => void;
  onRemove: () => void;
}) {
  return (
    <View style={styles.rowControls}>
      <Pressable style={styles.iconButton} onPress={() => onMove(-1)} disabled={index === 0}>
        <MaterialIcons name="arrow-upward" size={18} color={index === 0 ? colors.outlineVariant : colors.outline} />
      </Pressable>
      <Pressable style={styles.iconButton} onPress={() => onMove(1)} disabled={index === count - 1}>
        <MaterialIcons name="arrow-downward" size={18} color={index === count - 1 ? colors.outlineVariant : colors.outline} />
      </Pressable>
      <Pressable style={styles.iconButton} onPress={onRemove}>
        <MaterialIcons name="close" size={18} color={colors.outline} />
      </Pressable>
    </View>
  );
}

export default function Write() {
  const router = useRouter();
  const { id: recipeIdParam } = useLocalSearchParams<{ id?: string }>();
  const editingRecipeId = recipeIdParam ? Number(recipeIdParam) : null;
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
  const [unitPickerKey, setUnitPickerKey] = useState<string | null>(null);
  const unitBlurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [savedMembers, setSavedMembers] = useState<Member[]>([]);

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
          setIngredients(
            recipe.ingredients.length > 0
              ? recipe.ingredients.map((item) => ({
                  key: nextKey(),
                  id: item.id ?? null,
                  name: item.name,
                  amount: item.amount == null ? "" : String(item.amount),
                  unit: item.unit ?? "",
                }))
              : [emptyIngredient()]
          );
          setSteps(
            recipe.steps.length > 0
              ? recipe.steps.map((item) => ({ key: nextKey(), id: item.id ?? null, body: item.body, image_url: item.image_url }))
              : [emptyStep()]
          );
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

  function openUnitSuggestions(key: string) {
    if (unitBlurTimer.current) clearTimeout(unitBlurTimer.current);
    setUnitPickerKey(key);
  }

  function closeUnitSuggestions() {
    unitBlurTimer.current = setTimeout(() => setUnitPickerKey(null), UNIT_BLUR_DELAY_MS);
  }

  function updateStep(key: string, patch: Partial<StepDraft>) {
    setSteps((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  async function syncMembers(recipeId: number, authToken: string) {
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
    if (!title.trim()) {
      setErrorMessage("レシピのタイトルを入力してください。");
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
        .map(({ id, name, amount, unit }) => ({ id, name: name.trim(), amount: amount.trim() || null, unit: unit.trim() || null })),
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
      setErrorMessage(saveErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading || !token) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable style={styles.headerSide} onPress={() => router.back()}>
          <MaterialIcons name="close" size={22} color={colors.onSurfaceVariant} />
        </Pressable>
        <Text style={styles.headerTitle}>{editingRecipeId ? "レシピを編集" : "レシピを書く"}</Text>
        <View style={styles.headerSide} />
      </View>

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
            <Pressable style={styles.stepperButton} onPress={() => setServings((prev) => String(clampServings((Number(prev) || 1) - 1)))}>
              <MaterialIcons name="remove" size={18} color={colors.roastedBean} />
            </Pressable>
            <TextInput
              style={styles.stepperInput}
              value={servings}
              onChangeText={(text) => setServings(text.replace(/[^0-9]/g, "").slice(0, 2))}
              keyboardType="number-pad"
            />
            <Text style={styles.stepperUnit}>人分</Text>
            <Pressable style={styles.stepperButton} onPress={() => setServings((prev) => String(clampServings((Number(prev) || 0) + 1)))}>
              <MaterialIcons name="add" size={18} color={colors.roastedBean} />
            </Pressable>
          </View>
          <Text style={styles.label}>作れる熱源（当てはまるものすべて）</Text>
          <TagInput kind="heat" presets={HEAT_PRESETS} selected={heatSources} onChange={setHeatSources} placeholder="熱源を入力" />
          <Text style={styles.label}>必要な調理器具</Text>
          <TagInput kind="tool" presets={TOOL_PRESETS} selected={tools} onChange={setTools} placeholder="調理器具を入力" />
        </View>

        <View style={styles.field}>
          <Text style={styles.sectionTitle}>材料</Text>
          {ingredients.map((item, index) => (
            <View key={item.key} style={styles.ingredient}>
              <View style={styles.ingredientRow}>
                <TextInput
                  style={[styles.input, styles.ingredientName]}
                  value={item.name}
                  onChangeText={(text) => updateIngredient(item.key, { name: text })}
                  placeholder="材料名"
                />
                <TextInput
                  style={[styles.input, styles.ingredientAmount]}
                  value={item.amount}
                  onChangeText={(text) => updateIngredient(item.key, { amount: text })}
                  placeholder="分量"
                />
                <TextInput
                  style={[styles.input, styles.ingredientUnit]}
                  value={item.unit}
                  onChangeText={(text) => updateIngredient(item.key, { unit: text })}
                  onFocus={() => openUnitSuggestions(item.key)}
                  onBlur={closeUnitSuggestions}
                  placeholder="単位"
                />
                <RowControls
                  index={index}
                  count={ingredients.length}
                  onMove={(offset) => setIngredients((prev) => moveItem(prev, index, offset))}
                  onRemove={() => setIngredients((prev) => (prev.length > 1 ? prev.filter((row) => row.key !== item.key) : [emptyIngredient()]))}
                />
              </View>
              {unitPickerKey === item.key && unitSuggestions(item.unit).length > 0 ? (
                <View style={styles.unitChips}>
                  {unitSuggestions(item.unit).map((unit) => (
                    <Pressable
                      key={unit}
                      style={styles.unitChip}
                      onPress={() => {
                        updateIngredient(item.key, { unit });
                        setUnitPickerKey(null);
                      }}
                    >
                      <MaterialIcons name="add" size={14} color={colors.onSurfaceVariant} />
                      <Text style={styles.unitChipText}>{unit}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          ))}
          <Pressable style={styles.addButton} onPress={() => setIngredients((prev) => [...prev, emptyIngredient()])}>
            <MaterialIcons name="add" size={18} color={colors.roastedBean} />
            <Text style={styles.addButtonText}>材料を追加</Text>
          </Pressable>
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
            </View>
          ))}
          <Pressable style={styles.addButton} onPress={() => setSteps((prev) => [...prev, emptyStep()])}>
            <MaterialIcons name="add" size={18} color={colors.roastedBean} />
            <Text style={styles.addButtonText}>手順を追加</Text>
          </Pressable>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>変更メモ（変更履歴に表示されます）</Text>
          <TextInput
            style={styles.input}
            value={commitMessage}
            onChangeText={setCommitMessage}
            placeholder={editingRecipeId ? "例: 砂糖を減らして甘さ控えめにした" : "例: はじめて投稿"}
          />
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
        <Pressable style={styles.saveButton} onPress={handleSubmit} disabled={isSubmitting}>
          {isSubmitting ? (
            <ActivityIndicator size="small" color={colors.linenCream} />
          ) : (
            <Text style={styles.saveButtonText}>保存する</Text>
          )}
        </Pressable>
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  headerSide: {
    width: 40,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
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
  stepperButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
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
    flex: 1.3,
    width: 0,
  },
  ingredientUnit: {
    flex: 1.3,
    width: 0,
  },
  unitChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  unitChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  unitChipText: {
    fontSize: 12,
    color: colors.onSurface,
  },
  rowControls: {
    flexDirection: "row",
  },
  iconButton: {
    padding: 2,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.outlineVariant,
  },
  addButtonText: {
    fontSize: 13,
    color: colors.roastedBean,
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
  saveButton: {
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.roastedBean,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    fontWeight: "700",
    color: colors.linenCream,
  },
});
