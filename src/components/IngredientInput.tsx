import { forwardRef } from "react";
import { StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import { getIngredientSuggestions } from "../lib/api-recipe";
import { useSuggestions } from "../hooks/useSuggestions";
import { Chip, ChipRow } from "./Chip";

const SUGGESTION_LIMIT = 8;

// Registered names and units convert between grams and spoons; the author's own convert only as a guide.
export function OriginMark({ registered }: { registered: boolean }) {
  return registered ? (
    <MaterialIcons name="verified" size={14} color={colors.roastedBean} accessibilityLabel="登録済み" />
  ) : (
    <Text style={styles.own}>独自</Text>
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
  onPick: (name: string) => void;
  onLoad: (names: string[]) => void;
};

export function IngredientSuggestions({ name, onPick, onLoad }: SuggestionProps) {
  const typed = name.trim();
  const suggestions = useSuggestions("ingredient", typed, (q) =>
    getIngredientSuggestions(q).then((res) => {
      const names = res.data.map((item) => item.name);
      onLoad(names);
      return names;
    })
  );
  if (suggestions.length === 0) return null;
  return (
    <ChipRow>
      {suggestions.slice(0, SUGGESTION_LIMIT).map((suggestion) => (
        <Chip
          key={suggestion}
          label={suggestion}
          selected={suggestion === typed}
          leading={<MaterialIcons name="verified" size={14} color={suggestion === typed ? colors.linenCream : colors.roastedBean} />}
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
});
