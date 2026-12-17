import { useCallback, useState } from "react";
import { useFieldArray } from "react-hook-form";
import { StyleSheet, Switch, View } from "react-native";
import { KeyboardAwareScrollView, KeyboardStickyView } from "react-native-keyboard-controller";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { useBottomTabBarHeight } from "expo-router/tabs";
import { toast } from "sonner-native";
import { colors, spacing } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { useFocusedRequest } from "../../../hooks/useFocusedRequest";
import {
  useCurrentFormValue,
  useValidatedForm,
} from "../../../hooks/useValidatedForm";
import { errorReason } from "../../../lib/api";
import {
  fetchEditableRecipe,
  saveRecipe,
  type EditableRecipe,
} from "../../../lib/api-recipe";
import { recipeSchema } from "../../../lib/form-schemas";
import { AmountField } from "../../../components/form/AmountField";
import { ImageField } from "../../../components/form/ImageField";
import { IngredientNameField } from "../../../components/form/IngredientNameField";
import { FormScope } from "../../../components/form/FormScope";
import { ServingsStepper } from "../../../components/form/ServingsStepper";
import { TagInput } from "../../../components/form/TagInput";
import { StepNumber } from "../../../components/recipe/StepNumber";
import { TextField } from "../../../components/ui/TextField";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { RowControls } from "../../../components/ui/RowControls";
import { LoadingScreen } from "../../../components/ui/LoadingScreen";
import { Section } from "../../../components/ui/Section";
import { SettingRow } from "../../../components/ui/SettingRow";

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

export default function RecipeEditor() {
  const router = useRouter();
  const { id: editingRecipeId } = useLocalSearchParams<{ id?: string }>();
  const accessToken = useAuth().accessToken!;

  const loadRecipe = useCallback(
    async () => (await fetchEditableRecipe(editingRecipeId!, accessToken)).data,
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
  const visibility = useCurrentFormValue(recipeForm, "visibility");
  const tabBarHeight = useBottomTabBarHeight();
  const [saveBarHeight, setSaveBarHeight] = useState(0);

  async function sendRecipe(recipe: EditableRecipe) {
    try {
      const saveResponse = await saveRecipe(recipe, accessToken);
      router.replace(`/tabs/recipe/${saveResponse.data.id}`);
    } catch (error) {
      toast.error("レシピを保存できませんでした。", {
        description: errorReason(error),
      });
    }
  }

  if (savedRecipe.isLoading && !savedRecipe.data) {
    return <LoadingScreen />;
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{ title: editingRecipeId ? "レシピを編集" : "レシピを書く" }}
      />
      <FormScope form={recipeForm}>
        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          bottomOffset={saveBarHeight + spacing.xxxl}
        >
          <View style={styles.row}>
            <ImageField
              name="thumbnail"
              accessToken={accessToken}
              label="写真を追加"
              style={styles.thumbnailField}
            />
            <View style={styles.column}>
              <SettingRow title="タイトル*">
                <TextField
                  name="title"
                  placeholder="我が家の煮込みハンバーグ"
                />
              </SettingRow>
              <SettingRow title="説明">
                <TextField
                  name="description"
                  multiline
                  placeholder="このレシピのこだわりやポイント"
                />
              </SettingRow>
            </View>
          </View>

          <Section title="作る環境">
            <Card>
              <View style={styles.setupRows}>
                <SettingRow title="何人分">
                  <ServingsStepper name="servings" isEditable />
                </SettingRow>
                <SettingRow title="器具">
                  <TagInput
                    name="tools"
                    placeholder="IH、フライパン、電子レンジ など"
                  />
                </SettingRow>
              </View>
            </Card>
          </Section>

          <Section title="材料">
            <Card>
              <View style={styles.ingredientRows}>
                {ingredientLines.fields.map((ingredientLine, index) => (
                  <View key={ingredientLine.id} style={styles.rowContent}>
                    <IngredientNameField name={`ingredients.${index}`} />
                    <AmountField name={`ingredients.${index}.amount`} />
                    <RowControls
                      rowIndex={index}
                      rowCount={ingredientLines.fields.length}
                      onMove={(offset) =>
                        ingredientLines.move(index, index + offset)
                      }
                      onRemove={() => ingredientLines.remove(index)}
                    />
                  </View>
                ))}
                <Button
                  label="材料を追加"
                  icon="add"
                  variant="dashed"
                  onPress={() => ingredientLines.append(EMPTY_INGREDIENT)}
                />
              </View>
            </Card>
          </Section>

          <Section title="作り方">
            {stepLines.fields.map((stepLine, index) => (
              <Card key={stepLine.id}>
                <View style={styles.editableRow}>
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
                    />
                    <ImageField
                      name={`steps.${index}.image_url`}
                      accessToken={accessToken}
                      label="写真"
                      style={styles.stepImageField}
                    />
                  </View>
                </View>
              </Card>
            ))}
            <Button
              label="手順を追加"
              icon="add"
              variant="dashed"
              onPress={() => stepLines.append(EMPTY_STEP)}
            />
          </Section>

          <SettingRow title="変更メモ">
            <TextField name="commit_message" placeholder="手順を修正" />
          </SettingRow>

          {visibility ? (
            <Card>
              <SettingRow
                icon={visibility === "public" ? "public" : "lock"}
                title={visibility === "public" ? "公開" : "非公開"}
                hint={
                  visibility === "public"
                    ? "だれでも見られます。"
                    : "自分と、メンバーだけが見られます。"
                }
                control={
                  <Switch
                    value={visibility === "public"}
                    onValueChange={(shouldBePublic) =>
                      recipeForm.setValue(
                        "visibility",
                        shouldBePublic ? "public" : "private",
                      )
                    }
                  />
                }
              />
            </Card>
          ) : null}
        </KeyboardAwareScrollView>
      </FormScope>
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
        />
      </KeyboardStickyView>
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
