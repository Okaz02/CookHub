import type { Dispatch, SetStateAction } from "react";
import { StyleSheet, Text, View } from "react-native";
import { moveItem } from "../../lib/api-recipe";
import { createEmptyIngredientDraft, removeLine, updateLine, type IngredientDraft } from "../../lib/recipe-draft";
import { useDelayedBlur } from "../../hooks/useDelayedBlur";
import { AmountInput, UnitChips } from "../form/AmountInput";
import { IngredientNameInput, IngredientSuggestions } from "../form/IngredientInput";
import { RowControls } from "../ui/RowControls";
import { Button } from "../ui/Button";
import { formStyles } from "./formStyles";

type Field = { key: string; field: "name" | "amount" };

type Props = {
  ingredients: IngredientDraft[];
  onChange: Dispatch<SetStateAction<IngredientDraft[]>>;
  // Names found in the food table, marked in the list and the suggestions.
  knownNames: Set<string>;
  onKnownNames: (names: string[]) => void;
};

export function IngredientEditor({ ingredients, onChange, knownNames, onKnownNames }: Props) {
  const focused = useDelayedBlur<Field>();
  const update = (key: string, patch: Partial<IngredientDraft>) => onChange((prev) => updateLine(prev, key, patch));
  const isOpen = (key: string, field: Field["field"]) => focused.focusedField?.key === key && focused.focusedField.field === field;

  return (
    <View style={formStyles.field}>
      <Text style={formStyles.sectionTitle}>材料</Text>
      <Text style={formStyles.hint}>印の付いた材料は、gと大さじの換算や塩分・糖質の計算に使われます。</Text>
      {ingredients.map((item, index) => (
        <View key={item.key} style={styles.ingredient}>
          <View style={styles.row}>
            {/* Each field keeps its suggestions under it, within its own width. */}
            <View style={styles.nameColumn}>
              <IngredientNameInput
                value={item.name}
                isRegistered={knownNames.has(item.name.trim())}
                isActive={isOpen(item.key, "name")}
                onChangeText={(name) => update(item.key, { name })}
                onFocus={() => focused.focusField({ key: item.key, field: "name" })}
                onBlur={focused.blurAfterDelay}
              />
              {isOpen(item.key, "name") ? (
                <IngredientSuggestions
                  name={item.name}
                  registeredNames={knownNames}
                  onLoad={onKnownNames}
                  onPick={(name) => {
                    update(item.key, { name });
                    focused.clearFocusNow();
                  }}
                />
              ) : null}
            </View>
            <View style={styles.amountColumn}>
              <AmountInput
                value={item.amount}
                isActive={isOpen(item.key, "amount")}
                onChangeText={(amount) => update(item.key, { amount })}
                onFocus={() => focused.focusField({ key: item.key, field: "amount" })}
                onBlur={focused.blurAfterDelay}
              />
              {isOpen(item.key, "amount") ? (
                <UnitChips
                  amountText={item.amount}
                  onExpand={focused.cancelPendingBlur}
                  onChangeAmountText={(amount) => {
                    update(item.key, { amount });
                    focused.clearFocusNow();
                  }}
                />
              ) : null}
            </View>
            <RowControls
              rowIndex={index}
              rowCount={ingredients.length}
              onMove={(offset) => onChange((prev) => moveItem(prev, index, offset))}
              onRemove={() => onChange((prev) => removeLine(prev, item.key, createEmptyIngredientDraft))}
            />
          </View>
        </View>
      ))}
      <Button label="材料を追加" icon="add" variant="dashed" onPress={() => onChange((prev) => [...prev, createEmptyIngredientDraft()])} />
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
