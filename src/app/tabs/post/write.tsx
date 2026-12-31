import { useCallback, useState } from "react";
import { Controller, FormProvider, useFieldArray, useWatch } from "react-hook-form";
import { StyleSheet, Switch, View } from "react-native";
import { KeyboardAwareScrollView, KeyboardStickyView } from "react-native-keyboard-controller";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { useBottomTabBarHeight } from "expo-router/tabs";
import { toast } from "sonner-native";
import { colors, spacing } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { useFocusedRequest } from "../../../hooks/useFocusedRequest";
import { useValidatedForm } from "../../../hooks/useValidatedForm";
import { errorReason } from "../../../lib/api";
import {
  fetchEditableRecipe,
  saveRecipe,
  type EditableRecipe,
  type Visibility,
} from "../../../lib/api-recipe";
import { MAX_AMOUNT_LENGTH, MAX_NAME_LENGTH, MAX_RECIPE_LINES, MAX_TEXT_LENGTH, recipeSchema } from "../../../lib/form-schemas";
import { addTool } from "../../../lib/recipe-format";
import {
  amountTextWithUnit,
  isKnownUnit,
  parseAmountText,
  UNITS,
} from "../../../lib/units";
import { ImageField } from "../../../components/form/ImageField";
import { IngredientSuggestions } from "../../../components/form/IngredientSuggestions";
import { InputWithSuggestions } from "../../../components/form/InputWithSuggestions";
import { RegisteredNameMark } from "../../../components/form/RegisteredNameMark";
import { ServingsStepper } from "../../../components/form/ServingsStepper";
import { TagInput } from "../../../components/form/TagInput";
import { StepNumber } from "../../../components/recipe/StepNumber";
import { TextField } from "../../../components/ui/TextField";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { Chip } from "../../../components/ui/Chip";
import { ChipRow } from "../../../components/ui/ChipRow";
import { RowControls } from "../../../components/ui/RowControls";
import type { IconName } from "../../../components/ui/icons";
import { EmptyState } from "../../../components/ui/EmptyState";
import { LoadingScreen } from "../../../components/ui/LoadingScreen";
import { Section } from "../../../components/ui/Section";
import { SettingRow } from "../../../components/ui/SettingRow";
import { Screen } from "../../../components/ui/Screen";

const EMPTY_INGREDIENT = { id: null, name: "", amount: "", registered: false };
const EMPTY_STEP = { id: null, body: "", image_url: null };

const NEW_RECIPE: EditableRecipe = {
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
};

const VISIBILITY_LOOK: Record<Visibility, { icon: IconName; title: string; hint: string }> = {
  public: { icon: "public", title: "公開", hint: "だれでも見られます。" },
  private: { icon: "lock", title: "非公開", hint: "自分と、メンバーだけが見られます。" },
};

const UNIT_NAMES = UNITS.map((unitDefinition) => unitDefinition.name);
const COMMON_UNITS_FIRST = [
  ...new Set(["g", "大さじ", "小さじ", "個", "mL", "少々", "適量", ...UNIT_NAMES]),
];

function unitsStartingWithTyped(unit: string | null): string[] {
  if (!unit || isKnownUnit(unit)) return [];
  const typedUnitLowercase = unit.toLowerCase();
  return UNIT_NAMES.filter((unitName) =>
    unitName.toLowerCase().startsWith(typedUnitLowercase),
  );
}

// The router keeps this screen mounted when only the id changes, so the key gives each recipe an
// editor of its own; unsaved edits of one recipe must never reach another.
export default function RecipeEditorScreen() {
  const { id: editingRecipeId } = useLocalSearchParams<{ id?: string }>();
  return <RecipeEditor key={editingRecipeId ?? "new"} editingRecipeId={editingRecipeId} />;
}

function RecipeEditor({ editingRecipeId }: { editingRecipeId?: string }) {
  const router = useRouter();
  const accessToken = useAuth().accessToken!;

  const loadRecipe = useCallback(
    () => fetchEditableRecipe(editingRecipeId!, accessToken),
    [editingRecipeId, accessToken],
  );
  const savedRecipe = useFocusedRequest(
    editingRecipeId ? loadRecipe : null,
    "レシピを読み込めませんでした。",
  );
  const recipeForm = useValidatedForm(recipeSchema, NEW_RECIPE, {
    loadedValues: savedRecipe.data,
  });
  const ingredientLines = useFieldArray({
    control: recipeForm.control,
    name: "ingredients",
  });
  const stepLines = useFieldArray({
    control: recipeForm.control,
    name: "steps",
  });
  const visibility = useWatch({
    control: recipeForm.control,
    name: "visibility",
  });
  const isIngredientListFull = ingredientLines.fields.length >= MAX_RECIPE_LINES;
  const isStepListFull = stepLines.fields.length >= MAX_RECIPE_LINES;
  const tabBarHeight = useBottomTabBarHeight();
  const [saveBarHeight, setSaveBarHeight] = useState(0);
  const [typedToolName, setTypedToolName] = useState("");
  const [uploadingPhotoCount, setUploadingPhotoCount] = useState(0);

  function countUploadingPhotos(isUploading: boolean) {
    setUploadingPhotoCount((previousCount) => previousCount + (isUploading ? 1 : -1));
  }

  async function sendRecipe(recipe: EditableRecipe) {
    try {
      const { id: savedRecipeId } = await saveRecipe({ ...recipe, tools: addTool(recipe.tools, typedToolName) }, accessToken);
      router.dismissTo("/tabs/post");
      router.push(`/tabs/recipe/${savedRecipeId}`);
    } catch (error) {
      toast.error("レシピを保存できませんでした。", {
        description: errorReason(error),
      });
    }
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
          <InputWithSuggestions
            style={styles.ingredientName}
            value={ingredient.name}
            onChangeText={(typedName) =>
              changeIngredient({
                ...ingredient,
                name: typedName,
                registered: false,
              })
            }
            placeholder="材料名"
            maxLength={MAX_NAME_LENGTH}
            trailing={
              ingredient.name.trim() ? (
                <RegisteredNameMark isRegistered={ingredient.registered} />
              ) : null
            }
            renderSuggestions={(closeSuggestions) => (
              <IngredientSuggestions
                name={ingredient.name}
                onPick={(pickedName, isRegistered) => {
                  changeIngredient({
                    ...ingredient,
                    name: pickedName,
                    registered: isRegistered,
                  });
                  closeSuggestions();
                }}
              />
            )}
          />
        )}
      />
      <Controller
        control={recipeForm.control}
        name={`ingredients.${index}.amount`}
        render={({ field: { value: amountText, onChange: changeAmountText } }) => (
          <InputWithSuggestions
            style={styles.ingredientAmount}
            value={amountText}
            onChangeText={changeAmountText}
            placeholder="200g、大さじ1"
            maxLength={MAX_AMOUNT_LENGTH}
            autoCapitalize="none"
            autoCorrect={false}
            renderSuggestions={(closeSuggestions) => {
              const { amount, unit } = parseAmountText(amountText);
              // Nothing to put a unit on yet: the chips wait until a number or the start of a unit is typed.
              if (amount === null && unit === null) return null;
              const matchingUnits = unitsStartingWithTyped(unit);
              const unitChoices =
                matchingUnits.length > 0 ? matchingUnits : COMMON_UNITS_FIRST;
              return (
                <ChipRow layout="scroll">
                  {unitChoices.map((unitName) => (
                    <Chip
                      key={unitName}
                      label={unitName}
                      isSelected={unitName === unit}
                      onPress={() => {
                        changeAmountText(
                          amountTextWithUnit(
                            amountText,
                            unitName === unit ? "" : unitName,
                          ),
                        );
                        closeSuggestions();
                      }}
                    />
                  ))}
                </ChipRow>
              );
            }}
          />
        )}
      />
      <RowControls
        rowIndex={index}
        rowCount={ingredientLines.fields.length}
        onMove={(offset) => ingredientLines.move(index, index + offset)}
        onRemove={() => ingredientLines.remove(index)}
      />
    </View>
  ));

  return (
    <Screen preset="fixed">
      <Stack.Screen
        options={{ title: editingRecipeId ? "レシピを編集" : "レシピを書く" }}
      />
      <FormProvider {...recipeForm}>
        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          bottomOffset={saveBarHeight + spacing.xxxl}
        >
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
            <Card style={styles.setupRows}>
              <SettingRow title="何人分">
                <ServingsStepper variant="typed" />
              </SettingRow>
              <SettingRow title="器具">
                <TagInput typedText={typedToolName} onChangeTypedText={setTypedToolName} placeholder="IH、フライパン、電子レンジ など" />
              </SettingRow>
            </Card>
          </Section>

          <Section title="材料">
            <Card style={styles.ingredientRows}>
              {ingredientRows}
              <Button
                label={isIngredientListFull ? `材料は${MAX_RECIPE_LINES}行まで` : "材料を追加"}
                icon="add"
                variant="dashed"
                onPress={() => ingredientLines.append(EMPTY_INGREDIENT)}
                disabled={isIngredientListFull}
              />
            </Card>
          </Section>

          <Section title="作り方">
            {stepLines.fields.map((stepLine, index) => (
              <Card key={stepLine.id} style={styles.editableRow}>
                <View style={styles.rowHeader}>
                  <StepNumber number={index + 1} />
                  <RowControls
                    rowIndex={index}
                    rowCount={stepLines.fields.length}
                    onMove={(offset) => stepLines.move(index, index + offset)}
                    onRemove={() => stepLines.remove(index)}
                  />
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

          <SettingRow title="変更メモ">
            <TextField name="commit_message" placeholder="手順を修正" maxLength={MAX_NAME_LENGTH} />
          </SettingRow>

          {visibility !== null && (
            <Card>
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
            </Card>
          )}
        </KeyboardAwareScrollView>
      </FormProvider>
      <KeyboardStickyView
        offset={{ opened: tabBarHeight }}
        onLayout={(layoutEvent) => setSaveBarHeight(layoutEvent.nativeEvent.layout.height)}
        style={styles.bottomBar}
      >
        <Button
          label="保存する"
          size="lg"
          onPress={recipeForm.submitWith(sendRecipe)}
          isLoading={recipeForm.isSubmitting}
          disabled={uploadingPhotoCount > 0}
        />
      </KeyboardStickyView>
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
    width: 88,
  },
  bottomBar: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    backgroundColor: colors.surface,
  },
  ingredientRows: {
    gap: spacing.sm,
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
  },
  rowContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  setupRows: {
    gap: spacing.sm,
  },
});
