import { useCallback, useState } from "react";
import { Text, View, TextInput, Pressable, ScrollView, ActivityIndicator, StyleSheet, Switch } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { ApiError } from "../../../lib/api";
import {
  createRecipe,
  getRecipe,
  isDraftStatus,
  isHttpUrl,
  isPrivateStatus,
  toRecipeStatus,
  updateRecipe,
  type Environment,
  type Ingredient,
  type Step,
} from "../../../lib/api-recipe";

const SERVING_PRESETS = ["1人分", "2人分", "3〜4人"];
const SERVING_CUSTOM = "その他";
const SERVING_KEY = "人数";
const ENVIRONMENT_PRESETS = ["調理器具", "熱源", "調理時間"];

type IngredientDraft = { key: string; id: number | null; name: string; amount: string; unit: string };
type StepDraft = Step & { key: string };
type EnvironmentDraft = { key: string; id: number | null; key_name: string; value: string };

let draftKeySeed = 0;
function nextKey() {
  draftKeySeed += 1;
  return `draft-${draftKeySeed}`;
}

export default function Write() {
  const router = useRouter();
  const { id: recipeIdParam } = useLocalSearchParams<{ id?: string }>();
  const editingRecipeId = recipeIdParam ? Number(recipeIdParam) : null;
  const { token } = useAuth();

  const [isLoading, setIsLoading] = useState(Boolean(editingRecipeId));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [isDraft, setIsDraft] = useState(true);
  const [isPrivate, setIsPrivate] = useState(false);
  const [serving, setServing] = useState("2人分");
  const [servingEnvId, setServingEnvId] = useState<number | null>(null);
  const [isCustomServing, setIsCustomServing] = useState(false);
  const [extraEnvironment, setExtraEnvironment] = useState<EnvironmentDraft[]>([]);
  const [commitMessage, setCommitMessage] = useState("");
  const [ingredients, setIngredients] = useState<IngredientDraft[]>([
    { key: nextKey(), id: null, name: "", amount: "", unit: "" },
  ]);
  const [steps, setSteps] = useState<StepDraft[]>([{ key: nextKey(), body: "", image_url: null }]);

  useFocusEffect(
    useCallback(() => {
      if (!editingRecipeId) return;
      let cancelled = false;
      setIsLoading(true);
      getRecipe(editingRecipeId, token)
        .then((res) => {
          if (cancelled) return;
          const recipe = res.data;
          setTitle(recipe.title);
          setDescription(recipe.description ?? "");
          setThumbnail(recipe.thumbnail ?? "");
          setIsDraft(isDraftStatus(recipe.recipe_status));
          setIsPrivate(isPrivateStatus(recipe.recipe_status));
          const servingEnv = recipe.environment.find((env) => env.key_name === SERVING_KEY);
          if (servingEnv) {
            setServing(servingEnv.value);
            setServingEnvId(servingEnv.id ?? null);
            setIsCustomServing(!SERVING_PRESETS.includes(servingEnv.value));
          }
          setExtraEnvironment(
            recipe.environment
              .filter((env) => env.key_name !== SERVING_KEY)
              .map((env) => ({ key: nextKey(), id: env.id ?? null, key_name: env.key_name, value: env.value }))
          );
          setIngredients(
            recipe.ingredients.length > 0
              ? recipe.ingredients.map((item) => ({
                  key: nextKey(),
                  id: item.id ?? null,
                  name: item.name,
                  amount: item.amount == null ? "" : String(item.amount),
                  unit: item.unit ?? "",
                }))
              : [{ key: nextKey(), id: null, name: "", amount: "", unit: "" }]
          );
          setSteps(
            recipe.steps.length > 0
              ? recipe.steps.map((item) => ({ ...item, key: nextKey() }))
              : [{ key: nextKey(), body: "", image_url: null }]
          );
        })
        .catch(() => {
          if (!cancelled) setErrorMessage("レシピの読み込みに失敗しました。");
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }, [editingRecipeId, token])
  );

  function updateIngredient(key: string, patch: Partial<Omit<IngredientDraft, "key">>) {
    setIngredients((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function removeIngredient(key: string) {
    setIngredients((prev) => (prev.length > 1 ? prev.filter((item) => item.key !== key) : prev));
  }

  function updateStep(key: string, patch: Partial<Step>) {
    setSteps((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function updateEnvironment(key: string, patch: Partial<Omit<EnvironmentDraft, "key">>) {
    setExtraEnvironment((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function removeEnvironment(key: string) {
    setExtraEnvironment((prev) => prev.filter((item) => item.key !== key));
  }

  function removeStep(key: string) {
    setSteps((prev) => (prev.length > 1 ? prev.filter((item) => item.key !== key) : prev));
  }

  async function handleSubmit(nextIsDraft: boolean) {
    if (!token) {
      router.push("/login");
      return;
    }
    if (!title.trim()) {
      setErrorMessage("レシピのタイトルを入力してください。");
      return;
    }

    if (!serving.trim()) {
      setErrorMessage("分量を選択または入力してください。");
      return;
    }

    const urls = [thumbnail, ...steps.map((step) => step.image_url ?? "")].map((url) => url.trim()).filter(Boolean);
    if (urls.some((url) => !isHttpUrl(url))) {
      setErrorMessage("画像URLは http:// または https:// で始まるものを入力してください。");
      return;
    }

    if (extraEnvironment.some((item) => !item.key_name.trim() !== !item.value.trim())) {
      setErrorMessage("必須環境は項目と内容の両方を入力してください。");
      return;
    }

    const environment: Environment[] = [
      { id: servingEnvId, key_name: SERVING_KEY, value: serving.trim() },
      ...extraEnvironment
        .filter((item) => item.key_name.trim() && item.value.trim())
        .map(({ id, key_name, value }) => ({ id, key_name: key_name.trim(), value: value.trim() })),
    ];
    const cleanedIngredients: Ingredient[] = ingredients
      .filter((item) => item.name.trim())
      .map(({ id, name, amount, unit }) => ({
        id,
        name: name.trim(),
        amount: amount.trim() || null,
        unit: unit.trim() || null,
      }));
    const cleanedSteps: Step[] = steps
      .filter((item) => item.body.trim())
      .map(({ id, body, image_url }) => ({ id: id ?? null, body, image_url: image_url || null }));

    setErrorMessage("");
    setIsSubmitting(true);
    try {
      const input = {
        title,
        description,
        thumbnail: thumbnail || null,
        recipe_status: toRecipeStatus(nextIsDraft, isPrivate),
        environment,
        ingredients: cleanedIngredients,
        steps: cleanedSteps,
        commit_message: commitMessage || undefined,
      };

      const res = editingRecipeId
        ? await updateRecipe(editingRecipeId, input, token)
        : await createRecipe(input, token);

      router.replace(`/tabs/recipe/${res.data.id}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrorMessage("同じ名前のレシピを既に持っています。");
      } else if (error instanceof ApiError && error.status === 403) {
        setErrorMessage("このレシピを編集する権限がありません。");
      } else if (error instanceof ApiError && error.status === 400) {
        setErrorMessage(`入力内容を確認してください。（${error.message}）`);
      } else {
        setErrorMessage("保存に失敗しました。");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable style={styles.discardButton} onPress={() => router.back()}>
          <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
          <Text style={styles.discardText}>破棄</Text>
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{editingRecipeId ? "レシピを編集" : "レシピを書く"}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>
            サムネイル画像URL
          </Text>
          <TextInput
            style={styles.titleInput}
            value={thumbnail}
            onChangeText={setThumbnail}
            placeholder="https://example.com/photo.png"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>
            レシピのタイトル <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.titleInput}
            value={title}
            onChangeText={setTitle}
            placeholder="例: 我が家の絶品ふっくら煮込みハンバーグ"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>説明</Text>
          <TextInput
            style={styles.catchphraseInput}
            multiline
            numberOfLines={2}
            value={description}
            onChangeText={setDescription}
            placeholder="このレシピの説明やこだわりを書きましょう"
          />
        </View>

        <View style={styles.presetsCard}>
          <View style={styles.presetsHeaderRow}>
            <View style={styles.presetsHeaderLeft}>
              <MaterialIcons name="restaurant" size={16} color={colors.mutedForest} />
              <Text style={styles.presetsHeaderLabel}>分量</Text>
            </View>
            <Text style={styles.presetsHeaderValue}>現在: {serving.trim() || "未入力"}</Text>
          </View>
          <View style={styles.servingPillRow}>
            {SERVING_PRESETS.map((preset) => {
              const isActive = !isCustomServing && serving === preset;
              return (
                <Pressable
                  key={preset}
                  style={[styles.servingPill, isActive && styles.servingPillActive]}
                  onPress={() => {
                    setIsCustomServing(false);
                    setServing(preset);
                  }}
                >
                  <Text style={isActive ? styles.servingPillActiveText : styles.servingPillText}>
                    {preset}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              style={[styles.servingPill, isCustomServing && styles.servingPillActive]}
              onPress={() => {
                setIsCustomServing(true);
                setServing("");
              }}
            >
              <Text style={isCustomServing ? styles.servingPillActiveText : styles.servingPillText}>
                {SERVING_CUSTOM}
              </Text>
            </Pressable>
          </View>
          {isCustomServing ? (
            <TextInput
              style={styles.titleInput}
              value={serving}
              onChangeText={setServing}
              placeholder="自由入力（例: 4〜6人分）"
            />
          ) : null}
        </View>

        <View style={styles.presetsCard}>
          <View style={styles.presetsHeaderRow}>
            <View style={styles.presetsHeaderLeft}>
              <MaterialIcons name="kitchen" size={16} color={colors.mutedForest} />
              <Text style={styles.presetsHeaderLabel}>その他の必須環境（調理器具など）</Text>
            </View>
          </View>
          {extraEnvironment.map((item) => (
            <View key={item.key} style={styles.ingredientRow}>
              <TextInput
                style={styles.environmentKeyInput}
                value={item.key_name}
                onChangeText={(text) => updateEnvironment(item.key, { key_name: text })}
                placeholder="項目（例: 調理器具）"
              />
              <TextInput
                style={styles.ingredientNameInput}
                value={item.value}
                onChangeText={(text) => updateEnvironment(item.key, { value: text })}
                placeholder="内容（例: フライパン）"
              />
              <Pressable style={styles.ingredientDeleteButton} onPress={() => removeEnvironment(item.key)}>
                <MaterialIcons name="close" size={18} color={colors.outlineVariant} />
              </Pressable>
            </View>
          ))}
          <View style={styles.servingPillRow}>
            {ENVIRONMENT_PRESETS.map((preset) => (
              <Pressable
                key={preset}
                style={styles.servingPill}
                onPress={() =>
                  setExtraEnvironment((prev) => [...prev, { key: nextKey(), id: null, key_name: preset, value: "" }])
                }
              >
                <Text style={styles.servingPillText}>+ {preset}</Text>
              </Pressable>
            ))}
            <Pressable
              style={styles.servingPill}
              onPress={() =>
                setExtraEnvironment((prev) => [...prev, { key: nextKey(), id: null, key_name: "", value: "" }])
              }
            >
              <Text style={styles.servingPillText}>+ 自由入力</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>材料</Text>
          </View>

          <View style={styles.ingredientList}>
            {ingredients.map((item) => (
              <View key={item.key} style={styles.ingredientRow}>
                <TextInput
                  style={styles.ingredientNameInput}
                  value={item.name}
                  onChangeText={(text) => updateIngredient(item.key, { name: text })}
                  placeholder="材料名（例: 玉ねぎ）"
                />
                <TextInput
                  style={styles.ingredientAmountInput}
                  value={item.amount}
                  onChangeText={(text) => updateIngredient(item.key, { amount: text })}
                  placeholder="分量"
                />
                <TextInput
                  style={styles.ingredientUnitInput}
                  value={item.unit}
                  onChangeText={(text) => updateIngredient(item.key, { unit: text })}
                  placeholder="単位"
                />
                <Pressable style={styles.ingredientDeleteButton} onPress={() => removeIngredient(item.key)}>
                  <MaterialIcons name="close" size={18} color={colors.outlineVariant} />
                </Pressable>
              </View>
            ))}
          </View>

          <Pressable
            style={styles.dashedAddButton}
            onPress={() =>
              setIngredients((prev) => [...prev, { key: nextKey(), id: null, name: "", amount: "", unit: "" }])
            }
          >
            <MaterialIcons name="add" size={18} color={colors.roastedBean} />
            <Text style={styles.dashedAddButtonText}>材料を追加する</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>作り方・手順</Text>
          </View>

          <View style={styles.stepList}>
            {steps.map((step, stepIndex) => (
              <View key={step.key} style={styles.stepCard}>
                <View style={styles.stepHeaderRow}>
                  <View style={styles.stepHeaderLeft}>
                    <View style={styles.stepNumberCircle}>
                      <Text style={styles.stepNumberText}>{stepIndex + 1}</Text>
                    </View>
                  </View>
                  <Pressable onPress={() => removeStep(step.key)}>
                    <MaterialIcons name="delete" size={18} color={colors.outline} />
                  </Pressable>
                </View>
                <TextInput
                  style={styles.stepTextArea}
                  multiline
                  numberOfLines={3}
                  value={step.body}
                  onChangeText={(text) => updateStep(step.key, { body: text })}
                  placeholder="手順を入力"
                />
                <TextInput
                  style={styles.titleInput}
                  value={step.image_url ?? ""}
                  onChangeText={(text) => updateStep(step.key, { image_url: text || null })}
                  placeholder="画像URL（任意）"
                  autoCapitalize="none"
                />
              </View>
            ))}
          </View>

          <Pressable
            style={styles.dashedAddButton}
            onPress={() => setSteps((prev) => [...prev, { key: nextKey(), body: "", image_url: null }])}
          >
            <MaterialIcons name="add" size={18} color={colors.roastedBean} />
            <Text style={styles.dashedAddButtonText}>手順を追加する</Text>
          </Pressable>
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>変更メモ（任意・変更履歴に表示されます）</Text>
          <TextInput
            style={styles.titleInput}
            value={commitMessage}
            onChangeText={setCommitMessage}
            placeholder={editingRecipeId ? "例: 砂糖を減らして甘さ控えめにした" : "例: はじめて投稿"}
          />
        </View>

        <View style={styles.stateRow}>
          <MaterialIcons
            name={isDraft ? "edit-note" : "check-circle"}
            size={20}
            color={colors.mutedForest}
          />
          <View style={styles.stateRowText}>
            <Text style={styles.stateTitle}>状態</Text>
            <Text style={styles.stateSubtitle}>
              {isDraft ? "下書き（まだ公開していません）" : "公開済み"}
            </Text>
            <Text style={styles.stateHint}>
              {isDraft
                ? "下書きの間は公開範囲の設定に関わらず、自分以外には表示されません。"
                : "下の公開範囲の設定どおりに表示されます。"}
            </Text>
          </View>
        </View>

        <View style={styles.visibilityRow}>
          <View style={styles.visibilityRowLeft}>
            <MaterialIcons name={isPrivate ? "lock" : "public"} size={20} color={colors.mutedForest} />
            <View style={styles.visibilityRowText}>
              <Text style={styles.visibilityTitle}>公開範囲</Text>
              <Text style={styles.visibilitySubtitle}>
                {isPrivate ? "自分のみ（自分だけが閲覧可能）" : "全体公開（CookHubタイムラインに表示）"}
              </Text>
              <Text style={styles.visibilityHint}>
                下書きかどうかとは別の設定です。下書き保存でもこの設定は保持されます。
              </Text>
            </View>
          </View>
          <Switch value={!isPrivate} onValueChange={(value) => setIsPrivate(!value)} />
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.bottomBarRow}>
          <Pressable
            style={styles.draftSaveButton}
            onPress={() => handleSubmit(true)}
            disabled={isSubmitting}
          >
            <MaterialIcons
              name={isDraft ? "bookmark-border" : "undo"}
              size={18}
              color={colors.roastedBean}
            />
            <Text style={styles.draftSaveButtonText}>{isDraft ? "下書き保存" : "下書きに戻す"}</Text>
          </Pressable>
          <Pressable
            style={styles.publishButton}
            onPress={() => handleSubmit(false)}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={colors.linenCream} />
            ) : (
              <>
                <MaterialIcons
                  name={isPrivate ? "lock" : "publish"}
                  size={18}
                  color={colors.linenCream}
                />
                <Text style={styles.publishButtonText}>
                  {!isDraft ? "更新する" : isPrivate ? "自分のみに公開" : "公開する"}
                </Text>
              </>
            )}
          </Pressable>
        </View>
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
  errorText: {
    color: colors.error,
    textAlign: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    backgroundColor: colors.surface,
  },
  discardButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  discardText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.onSurfaceVariant,
  },
  headerCenter: {
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 24,
  },
  field: {
    gap: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.roastedBean,
    marginBottom: 4,
  },
  required: {
    color: colors.error,
  },
  titleInput: {
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: "rgba(62,39,35,0.2)",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.onSurface,
  },
  catchphraseInput: {
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: "rgba(62,39,35,0.2)",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.onSurface,
    textAlignVertical: "top",
  },
  presetsCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
    gap: 12,
  },
  presetsHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  presetsHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  presetsHeaderLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.roastedBean,
  },
  presetsHeaderValue: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  servingPillRow: {
    flexDirection: "row",
    gap: 6,
  },
  servingPill: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: "center",
  },
  servingPillText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  servingPillActive: {
    borderColor: colors.roastedBean,
    backgroundColor: colors.roastedBean,
  },
  servingPillActiveText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.linenCream,
  },
  section: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  ingredientList: {
    gap: 8,
  },
  ingredientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  ingredientNameInput: {
    flex: 1,
    fontSize: 14,
    color: colors.onSurface,
    padding: 4,
  },
  environmentKeyInput: {
    width: 110,
    fontSize: 12,
    color: colors.onSurface,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ingredientAmountInput: {
    width: 60,
    fontSize: 12,
    textAlign: "right",
    color: colors.onSurface,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ingredientUnitInput: {
    width: 50,
    fontSize: 12,
    color: colors.onSurface,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ingredientDeleteButton: {
    padding: 4,
  },
  dashedAddButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(62,39,35,0.3)",
    backgroundColor: colors.surfaceContainerLow,
  },
  dashedAddButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.roastedBean,
  },
  stepList: {
    gap: 12,
  },
  stepCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    gap: 8,
  },
  stepHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepNumberCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.roastedBean,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.linenCream,
  },
  stepTextArea: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 8,
    padding: 8,
    fontSize: 12,
    color: colors.onSurface,
    textAlignVertical: "top",
  },
  stateRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  stateRowText: {
    flex: 1,
    gap: 2,
  },
  stateTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.roastedBean,
  },
  stateSubtitle: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  stateHint: {
    fontSize: 11,
    color: colors.mutedForest,
  },
  visibilityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  visibilityRowLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  visibilityRowText: {
    flex: 1,
    gap: 2,
  },
  visibilityTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.roastedBean,
  },
  visibilityHint: {
    fontSize: 11,
    color: colors.mutedForest,
  },
  visibilitySubtitle: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  bottomBar: {
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bottomBarRow: {
    flexDirection: "row",
    gap: 10,
  },
  draftSaveButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(62,39,35,0.3)",
    backgroundColor: colors.surfaceContainerLow,
  },
  draftSaveButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.roastedBean,
  },
  publishButton: {
    flex: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.roastedBean,
  },
  publishButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.linenCream,
  },
});
