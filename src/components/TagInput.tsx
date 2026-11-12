import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import { getSetupTags, type SetupTagKind } from "../lib/api-recipe";

const SUGGESTION_LIMIT = 10;
const DEBOUNCE_MS = 250;

type Props = {
  kind: SetupTagKind;
  presets: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder: string;
};

export function TagInput({ kind, presets, selected, onChange, placeholder }: Props) {
  const [text, setText] = useState("");
  const [used, setUsed] = useState<string[]>([]);
  const typed = text.trim();

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      getSetupTags(kind, typed)
        .then((res) => !cancelled && setUsed(res.data.map((tag) => tag.name)))
        .catch(() => {});
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [kind, typed]);

  const suggestions = [...new Set([...presets.filter((tag) => tag.includes(typed)), ...used])]
    .filter((tag) => !selected.includes(tag))
    .slice(0, SUGGESTION_LIMIT);

  function add(tag: string) {
    const value = tag.trim();
    if (value && !selected.includes(value)) onChange([...selected, value]);
    setText("");
  }

  return (
    <View style={styles.container}>
      {selected.length > 0 ? (
        <View style={styles.chips}>
          {selected.map((tag) => (
            <Pressable key={tag} style={[styles.chip, styles.selected]} onPress={() => onChange(selected.filter((item) => item !== tag))}>
              <Text style={styles.selectedText}>{tag}</Text>
              <MaterialIcons name="close" size={14} color={colors.linenCream} />
            </Pressable>
          ))}
        </View>
      ) : null}
      <View style={styles.inputRow}>
        <MaterialIcons name="sell" size={16} color={colors.outline} />
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => add(text)}
          placeholder={placeholder}
          placeholderTextColor={colors.outline}
          returnKeyType="done"
          submitBehavior="submit"
        />
        {typed ? (
          <Pressable onPress={() => add(text)}>
            <Text style={styles.addText}>追加</Text>
          </Pressable>
        ) : null}
      </View>
      {suggestions.length > 0 ? (
        <View style={styles.chips}>
          {suggestions.map((tag) => (
            <Pressable key={tag} style={styles.chip} onPress={() => add(tag)}>
              <MaterialIcons name="add" size={14} color={colors.onSurfaceVariant} />
              <Text style={styles.chipText}>{tag}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  chipText: {
    fontSize: 12,
    color: colors.onSurface,
  },
  selected: {
    backgroundColor: colors.roastedBean,
    borderColor: colors.roastedBean,
  },
  selectedText: {
    fontSize: 12,
    color: colors.linenCream,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 13,
    color: colors.onSurface,
  },
  addText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.roastedBean,
  },
});
