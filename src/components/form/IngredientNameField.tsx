import { StyleSheet } from "react-native";
import { useController } from "react-hook-form";
import type { EditableRecipe } from "../../lib/api-recipe";
import { IngredientSuggestions } from "./IngredientSuggestions";
import { InputWithSuggestions } from "./InputWithSuggestions";
import { RegisteredNameMark } from "./RegisteredNameMark";

type Props = {
  name: string;
};

export function IngredientNameField({ name }: Props) {
  const {
    field: { value: ingredient, onChange: changeIngredient },
  } = useController<Record<string, EditableRecipe["ingredients"][number]>>({ name });

  return (
    <InputWithSuggestions
      style={styles.field}
      value={ingredient.name}
      onChangeText={(typedName) =>
        changeIngredient({
          ...ingredient,
          name: typedName,
          registered: false,
        })
      }
      placeholder="材料名"
      trailing={ingredient.name.trim() ? <RegisteredNameMark isRegistered={ingredient.registered} /> : null}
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
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 3,
    width: 0,
  },
});
