import { forwardRef } from "react";
import { StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import { fetchIngredientSuggestions } from "../../lib/api-recipe";
import { useSuggestions } from "../../hooks/useSuggestions";
import { Chip, ChipRow } from "../ui/Chip";

const SUGGESTION_LIMIT = 8;

// Names in the food table convert between grams and spoons and count toward salt and 糖質; the author's own do not.
export function OriginMark({ registered, inverse = false }: { registered: boolean; inverse?: boolean }) {
  return registered ? (
    <MaterialIcons name="verified" size={14} color={inverse ? colors.linenCream : colors.roastedBean} accessibilityLabel="登録済み" />
  ) : (
    <Text style={[styles.own, inverse && styles.ownInverse]}>独自</Text>
  );
}

type NameProps = {
  value: string;
  registered: boolean;
  onChangeText: (name: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  active?: boolean;
  style?: StyleProp<ViewStyle>;
};

export const IngredientNameInput = forwardRef<TextInput, NameProps>(function IngredientNameInput(
  { value, registered, onChangeText, onFocus, onBlur, active = false, style },
  ref
) {
  return (
    <View style={[styles.box, active && styles.boxActive, style]}>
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
      {value.trim() ? <OriginMark registered={registered} /> : null}
    </View>
  );
});

type SuggestionProps = {
  name: string;
  registeredNames: Set<string>;
  onPick: (name: string) => void;
  onLoad: (registered: string[]) => void;
};

// Names from the food table and from other recipes; names in the table are marked.
export function IngredientSuggestions({ name, registeredNames, onPick, onLoad }: SuggestionProps) {
  const typed = name.trim();
  const suggestions = useSuggestions("ingredient", typed, (q) =>
    fetchIngredientSuggestions(q).then((res) => {
      onLoad(res.data.filter((item) => item.registered).map((item) => item.name));
      return res.data.map((item) => item.name);
    })
  );
  if (suggestions.length === 0) return null;
  return (
    <ChipRow>
      {suggestions.slice(0, SUGGESTION_LIMIT).map((suggestion) => (
        <Chip
          key={suggestion}
          label={suggestion}
          isSelected={suggestion === typed}
          leading={<OriginMark registered={registeredNames.has(suggestion)} inverse={suggestion === typed} />}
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
  boxActive: {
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
