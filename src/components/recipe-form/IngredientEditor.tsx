import type { Dispatch, SetStateAction } from "react";
import { StyleSheet, Text, View } from "react-native";
import { moveItem } from "../../lib/api-recipe";
import { createEmptyIngredientDraft, removeLine, updateLine, type IngredientDraft } from "../../lib/recipe-draft";
import { useDelayedBlur } from "../../hooks/useDelayedBlur";
import { AmountInput } from "../form/AmountInput";
import { UnitChips } from "../form/UnitChips";
import { IngredientNameInput } from "../form/IngredientNameInput";
import { IngredientSuggestions } from "../form/IngredientSuggestions";
import { RowControls } from "../ui/RowControls";
import { Button } from "../ui/Button";
import { formStyles } from "./formStyles";

type FocusedIngredientField = { key: string; field: "name" | "amount" };

type Props = {
  ingredients: IngredientDraft[];
  onChangeIngredients: Dispatch<SetStateAction<IngredientDraft[]>>;
  // Names found in the food table, marked in the list and the suggestions.
  registeredNames: Set<string>;
  onFindRegisteredNames: (names: string[]) => void;
};

export function IngredientEditor({ ingredients, onChangeIngredients, registeredNames, onFindRegisteredNames }: Props) {
  const ingredientFocus = useDelayedBlur<FocusedIngredientField>();
  const updateIngredient = (key: string, changes: Partial<IngredientDraft>) => onChangeIngredients((previousIngredients) => updateLine(previousIngredients, key, changes));
  const isFieldFocused = (key: string, field: FocusedIngredientField["field"]) => ingredientFocus.focusedField?.key === key && ingredientFocus.focusedField.field === field;

  return (
    <View style={formStyles.field}>
      <Text style={formStyles.sectionTitle}>材料</Text>
      <Text style={formStyles.hint}>印の付いた材料は、gと大さじの換算や塩分・糖質の計算に使われます。</Text>
      {ingredients.map((ingredient, index) => (
        <View key={ingredient.key} style={styles.ingredient}>
          <View style={styles.row}>
            {/* Each field keeps its suggestions under it, within its own width. */}
            <View style={styles.nameColumn}>
              <IngredientNameInput
                value={ingredient.name}
                isRegistered={registeredNames.has(ingredient.name.trim())}
                isFocused={isFieldFocused(ingredient.key, "name")}
                onChangeText={(name) => updateIngredient(ingredient.key, { name })}
                onFocus={() => ingredientFocus.focusField({ key: ingredient.key, field: "name" })}
                onBlur={ingredientFocus.blurAfterDelay}
              />
              {isFieldFocused(ingredient.key, "name") ? (
                <IngredientSuggestions
                  name={ingredient.name}
                  registeredNames={registeredNames}
                  onFindRegisteredNames={onFindRegisteredNames}
                  onPick={(name) => {
                    updateIngredient(ingredient.key, { name });
                    ingredientFocus.clearFocusNow();
                  }}
                />
              ) : null}
            </View>
            <View style={styles.amountColumn}>
              <AmountInput
                value={ingredient.amount}
                isFocused={isFieldFocused(ingredient.key, "amount")}
                onChangeText={(amount) => updateIngredient(ingredient.key, { amount })}
                onFocus={() => ingredientFocus.focusField({ key: ingredient.key, field: "amount" })}
                onBlur={ingredientFocus.blurAfterDelay}
              />
              {isFieldFocused(ingredient.key, "amount") ? (
                <UnitChips
                  amountText={ingredient.amount}
                  onExpand={ingredientFocus.cancelPendingBlur}
                  onChangeAmountText={(amount) => {
                    updateIngredient(ingredient.key, { amount });
                    ingredientFocus.clearFocusNow();
                  }}
                />
              ) : null}
            </View>
            <RowControls
              rowIndex={index}
              rowCount={ingredients.length}
              onMove={(offset) => onChangeIngredients((previousIngredients) => moveItem(previousIngredients, index, offset))}
              onRemove={() => onChangeIngredients((previousIngredients) => removeLine(previousIngredients, ingredient.key, createEmptyIngredientDraft))}
            />
          </View>
        </View>
      ))}
      <Button label="材料を追加" icon="add" variant="dashed" onPress={() => onChangeIngredients((previousIngredients) => [...previousIngredients, createEmptyIngredientDraft()])} />
    </View>
  );
}

const styles = StyleSheet.create({
  ingredient: {
    gap: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  nameColumn: {
    flex: 3,
    width: 0,
    gap: 6,
  },
  amountColumn: {
    flex: 2,
    width: 0,
    gap: 6,
  },
});
