import { forwardRef } from "react";
import { StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import { fetchIngredientSuggestions } from "../../lib/api-recipe";
import { useSuggestions } from "../../hooks/useSuggestions";
import { Chip, ChipRow } from "../ui/Chip";

const MAX_INGREDIENT_SUGGESTIONS = 8;

// Names in the food table convert between grams and spoons and count toward salt and 糖質; the author's own do not.
export function RegisteredNameMark({ isRegistered, isInverse = false }: { isRegistered: boolean; isInverse?: boolean }) {
  return isRegistered ? (
    <MaterialIcons name="verified" size={14} color={isInverse ? colors.linenCream : colors.roastedBean} accessibilityLabel="登録済み" />
  ) : (
    <Text style={[styles.own, isInverse && styles.ownInverse]}>独自</Text>
  );
}

type NameProps = {
  value: string;
  isRegistered: boolean;
  onChangeText: (name: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  isFocused?: boolean;
  style?: StyleProp<ViewStyle>;
};

export const IngredientNameInput = forwardRef<TextInput, NameProps>(function IngredientNameInput(
  { value, isRegistered, onChangeText, onFocus, onBlur, isFocused = false, style },
  ref
) {
  return (
    <View style={[styles.box, isFocused && styles.boxFocused, style]}>
      <TextInput
        ref={ref}
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder="材料名"
        placeholderTextColor={colors.outline}
      />
      {value.trim() ? <RegisteredNameMark isRegistered={isRegistered} /> : null}
    </View>
  );
});

type SuggestionProps = {
  name: string;
  registeredNames: Set<string>;
  onPick: (name: string) => void;
  onFindRegisteredNames: (registeredNames: string[]) => void;
};

// Names from the food table and from other recipes; names in the table are marked.
export function IngredientSuggestions({ name, registeredNames, onPick, onFindRegisteredNames }: SuggestionProps) {
  const typedName = name.trim();
  const suggestions = useSuggestions("ingredient", typedName, (searchText) =>
    fetchIngredientSuggestions(searchText).then((apiResponse) => {
      onFindRegisteredNames(apiResponse.data.filter((suggestion) => suggestion.registered).map((suggestion) => suggestion.name));
      return apiResponse.data.map((suggestion) => suggestion.name);
    })
  );
  if (suggestions.length === 0) return null;
  return (
    <ChipRow>
      {suggestions.slice(0, MAX_INGREDIENT_SUGGESTIONS).map((suggestion) => (
        <Chip
          key={suggestion}
          label={suggestion}
          isSelected={suggestion === typedName}
          leading={<RegisteredNameMark isRegistered={registeredNames.has(suggestion)} isInverse={suggestion === typedName} />}
          onPress={() => onPick(suggestion)}
        />
      ))}
    </ChipRow>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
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
    fontSize: 14,
    color: colors.onSurface,
  },
  own: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outline,
    fontSize: 10,
    color: colors.onSurfaceVariant,
  },
  ownInverse: {
    borderColor: colors.linenCream,
    color: colors.linenCream,
  },
});
