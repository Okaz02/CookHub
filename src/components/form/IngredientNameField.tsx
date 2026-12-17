import {
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { colors } from "../../theme";
import type { EditableRecipe } from "../../lib/api-recipe";
import { useDelayedBlur } from "../../hooks/useDelayedBlur";
import { IngredientSuggestions } from "./IngredientSuggestions";
import { RegisteredNameMark } from "./RegisteredNameMark";
import { useController } from "react-hook-form";

type Props = {
  name: string;
};

export function IngredientNameField({ name }: Props) {
  const {
    field: { value: ingredient, onChange: changeIngredient },
  } = useController<Record<string, EditableRecipe["ingredients"][number]>>({ name });
  const nameFocus = useDelayedBlur<true>();
  const isFocused = nameFocus.focusedField !== null;

  return (
    <View style={styles.field}>
      <View style={[styles.box, isFocused && styles.boxFocused]}>
        <TextInput
          style={styles.input}
          value={ingredient.name}
          onChangeText={(typedName) =>
            changeIngredient({
              ...ingredient,
              name: typedName,
              registered: false,
            })
          }
          onFocus={() => nameFocus.focusField(true)}
          onBlur={nameFocus.blurAfterDelay}
          placeholder="材料名"
          placeholderTextColor={colors.outline}
        />
        {ingredient.name.trim() ? (
          <RegisteredNameMark isRegistered={ingredient.registered} />
        ) : null}
      </View>
      {isFocused ? (
        <IngredientSuggestions
          name={ingredient.name}
          onPick={(pickedName, isRegistered) => {
            changeIngredient({
              ...ingredient,
              name: pickedName,
              registered: isRegistered,
            });
            nameFocus.clearFocusNow();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 3,
    width: 0,
    gap: 4,
  },
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  boxFocused: {
    borderColor: colors.dustyRose,
  },
  input: {
    flex: 1,
    minWidth: 24,
    height: "100%",
    fontSize: 12,
    color: colors.onSurface,
  },
});
