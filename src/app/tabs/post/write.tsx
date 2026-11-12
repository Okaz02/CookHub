import { useCallback, useState } from "react";
import { Text, View, TextInput, Pressable, ScrollView, ActivityIndicator, StyleSheet, Switch } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { ApiError } from "../../../lib/api";
import {
  clampServings,
  createRecipe,
  parseServings,
  SERVING_KEY,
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

const COOK_TIME_KEY = "調理時間";
const ENVIRONMENT_PRESETS: Record<string, string> = {
  調理器具: "例: フライパン",
  熱源: "例: IH・ガスコンロ",
};

type IngredientDraft = { key: string; id: number | null; name: string; amount: string; unit: string };
type StepDraft = Step & { key: string };
// isPreset: プリセットから追加した行は項目名を固定し、内容だけを入力させる
type EnvironmentDraft = { key: string; id: number | null; key_name: string; value: string; isPreset: boolean };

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
  // 共同編集者は内容だけ編集でき、下書き・公開範囲は変えられない（新規作成は常にオーナー）
  const [isOwner, setIsOwner] = useState(true);
  const [servings, setServings] = useState("2");
  const [servingEnvId, setServingEnvId] = useState<number | null>(null);
  const [cookTime, setCookTime] = useState("");
  const [cookTimeEnvId, setCookTimeEnvId] = useState<number | null>(null);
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
          setIsOwner(recipe.permissions.admin);
          const servingEnv = recipe.environment.find((env) => env.key_name === SERVING_KEY);
          if (servingEnv) {
            // 保存値は「N人分」。旧形式（「3〜4人」等）からは先頭の数値を取り出す
            setServings(String(parseServings(servingEnv.value) ?? ""));
            setServingEnvId(servingEnv.id ?? null);
          }
          const cookTimeEnv = recipe.environment.find((env) => env.key_name === COOK_TIME_KEY);
          if (cookTimeEnv) {
            setCookTime(cookTimeEnv.value);
            setCookTimeEnvId(cookTimeEnv.id ?? null);
          }
          setExtraEnvironment(
            recipe.environment
              .filter((env) => env !== servingEnv && env !== cookTimeEnv)
              .map((env) => ({
                key: nextKey(),
                id: env.id ?? null,
                key_name: env.key_name,
                value: env.value,
                isPreset: env.key_name in ENVIRONMENT_PRESETS,
              }))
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

    const servingsNumber = Number(servings);
    if (!servingsNumber || servingsNumber < 1) {
      setErrorMessage("何人分かを1以上の数で入力してください。");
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
      { id: servingEnvId, key_name: SERVING_KEY, value: `${servingsNumber}人分` },
      ...(cookTime.trim() ? [{ id: cookTimeEnvId, key_name: COOK_TIME_KEY, value: cookTime.trim() }] : []),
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
              <Text style={styles.presetsHeaderLabel}>
                何人分？ <Text style={styles.required}>*</Text>
              </Text>
            </View>
          </View>
          <View style={styles.servingStepperRow}>
            <Pressable
              style={styles.servingStepperButton}
              onPress={() => setServings((prev) => String(clampServings((Number(prev) || 1) - 1)))}
            >
              <MaterialIcons name="remove" size={18} color={colors.roastedBean} />
            </Pressable>
            <TextInput
              style={styles.servingNumberInput}
              value={servings}
              onChangeText={(text) => setServings(text.replace(/[^0-9]/g, "").slice(0, 2))}
              keyboardType="number-pad"
              placeholder="2"
            />
            <Text style={styles.servingUnitText}>人分</Text>
            <Pressable
              style={styles.servingStepperButton}
              onPress={() => setServings((prev) => String(clampServings((Number(prev) || 0) + 1)))}
            >
              <MaterialIcons name="add" size={18} color={colors.roastedBean} />
            </Pressable>
          </View>
        </View>

        <View style={styles.presetsCard}>
          <View style={styles.presetsHeaderRow}>
            <View style={styles.presetsHeaderLeft}>
              <MaterialIcons name="schedule" size={16} color={colors.mutedForest} />
              <Text style={styles.presetsHeaderLabel}>調理時間（任意）</Text>
            </View>
          </View>
          <TextInput
            style={styles.titleInput}
            value={cookTime}
            onChangeText={setCookTime}
            placeholder="例: 約30分"
          />
        </View>

        <View style={styles.presetsCard}>
          <View style={styles.presetsHeaderRow}>
            <View style={styles.presetsHeaderLeft}>
              <MaterialIcons name="kitchen" size={16} color={colors.mutedForest} />
              <Text style={styles.presetsHeaderLabel}>必要な調理器具・設備（任意）</Text>
            </View>
          </View>
          {extraEnvironment.map((item) => (
            <View key={item.key} style={styles.ingredientRow}>
              {item.isPreset ? (
                <Text style={styles.environmentKeyLabel}>{item.key_name}</Text>
              ) : (
                <TextInput
                  style={styles.environmentKeyInput}
                  value={item.key_name}
                  onChangeText={(text) => updateEnvironment(item.key, { key_name: text })}
                  placeholder="項目（例: オーブン）"
                />
              )}
              <TextInput
                style={styles.ingredientNameInput}
                value={item.value}
                onChangeText={(text) => updateEnvironment(item.key, { value: text })}
                placeholder={item.isPreset ? ENVIRONMENT_PRESETS[item.key_name] : "内容（例: 200℃に予熱）"}
              />
              <Pressable style={styles.ingredientDeleteButton} onPress={() => removeEnvironment(item.key)}>
                <MaterialIcons name="close" size={18} color={colors.outlineVariant} />
              </Pressable>
            </View>
          ))}
          <View style={styles.servingPillRow}>
            {Object.keys(ENVIRONMENT_PRESETS).map((preset) => (
              <Pressable
                key={preset}
                style={styles.servingPill}
                onPress={() =>
                  setExtraEnvironment((prev) => [
                    ...prev,
                    { key: nextKey(), id: null, key_name: preset, value: "", isPreset: true },
                  ])
                }
              >
                <Text style={styles.servingPillText}>+ {preset}</Text>
              </Pressable>
            ))}
            <Pressable
              style={styles.servingPill}
              onPress={() =>
                setExtraEnvironment((prev) => [
                  ...prev,
                  { key: nextKey(), id: null, key_name: "", value: "", isPreset: false },
                ])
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

        {isOwner ? (
          <>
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
                    ? "下書きの間は公開範囲の設定に関わらず、自分と共同編集者以外には表示されません。"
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
                    {isPrivate
                      ? "メンバーのみ（自分と共同編集者だけが閲覧可能）"
                      : "全体公開（CookHubタイムラインに表示）"}
                  </Text>
                  <Text style={styles.visibilityHint}>
                    下書きかどうかとは別の設定です。共同編集者はレシピ画面の「メンバー」から招待できます。
                  </Text>
                </View>
              </View>
              <Switch value={!isPrivate} onValueChange={(value) => setIsPrivate(!value)} />
            </View>
          </>
        ) : (
          <View style={styles.stateRow}>
            <MaterialIcons name="group" size={20} color={colors.mutedForest} />
            <View style={styles.stateRowText}>
              <Text style={styles.stateTitle}>共同編集者として編集中</Text>
              <Text style={styles.stateHint}>
                下書き・公開範囲の切り替えはオーナーだけができます。今の状態（
                {isDraft ? "下書き" : "公開済み"}・{isPrivate ? "メンバーのみ" : "全体公開"}）のまま保存されます。
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.bottomBarRow}>
          {isOwner ? (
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
          ) : null}
          <Pressable
            style={styles.publishButton}
            onPress={() => handleSubmit(isOwner ? false : isDraft)}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={colors.linenCream} />
            ) : (
              <>
                <MaterialIcons
                  name={!isOwner ? "save" : isPrivate ? "lock" : "publish"}
                  size={18}
                  color={colors.linenCream}
                />
                <Text style={styles.publishButtonText}>
                  {!isOwner ? "保存する" : !isDraft ? "更新する" : isPrivate ? "メンバーに公開" : "公開する"}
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
  servingStepperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  servingStepperButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: "center",
    justifyContent: "center",
  },
  servingNumberInput: {
    width: 64,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "600",
    color: colors.onSurface,
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: "rgba(62,39,35,0.2)",
    borderRadius: 8,
    paddingVertical: 6,
  },
  servingUnitText: {
    fontSize: 14,
    color: colors.onSurface,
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
  environmentKeyLabel: {
    width: 110,
    fontSize: 12,
    fontWeight: "600",
    color: colors.roastedBean,
    paddingHorizontal: 8,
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
