import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import { getSetupTags, type SetupTagKind } from "../lib/api-recipe";
import { Chip, ChipRow } from "./Chip";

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
        <ChipRow>
          {selected.map((tag) => (
            <Chip key={tag} label={tag} selected icon="close" iconAtEnd onPress={() => onChange(selected.filter((item) => item !== tag))} />
          ))}
        </ChipRow>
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
        <ChipRow>
          {suggestions.map((tag) => (
            <Chip key={tag} label={tag} icon="add" onPress={() => add(tag)} />
          ))}
        </ChipRow>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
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
