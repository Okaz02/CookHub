import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../../theme";
import { getSetupTags, type SetupTagKind } from "../../lib/api-recipe";
import { useSuggestions } from "../../hooks/useSuggestions";
import { Chip, ChipRow } from "../ui/Chip";

const SUGGESTION_LIMIT = 10;

type Props = {
  kind: SetupTagKind;
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder: string;
};

// Suggestions come from the setup_tags table; typing a new name adds it as a tag.
export function TagInput({ kind, selected, onChange, placeholder }: Props) {
  const [text, setText] = useState("");
  const typed = text.trim();
  const known = useSuggestions(kind, typed, (q) => getSetupTags(kind, q).then((res) => res.data.map((tag) => tag.name)));

  const suggestions = known.filter((tag) => !selected.includes(tag)).slice(0, SUGGESTION_LIMIT);

  function add(tag: string) {
    const value = tag.trim();
    if (value && !selected.includes(value)) onChange([...selected, value]);
    setText("");
  }

  return (
    <View style={styles.container}>
      <View style={styles.box}>
        {selected.map((tag) => (
          <Chip key={tag} label={tag} selected icon="close" iconAtEnd onPress={() => onChange(selected.filter((item) => item !== tag))} />
        ))}
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => add(text)}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === "Backspace" && text === "" && selected.length > 0) onChange(selected.slice(0, -1));
          }}
          placeholder={selected.length > 0 ? "" : placeholder}
          placeholderTextColor={colors.outline}
          returnKeyType="done"
          submitBehavior="submit"
        />
        {typed ? (
          <Pressable onPress={() => add(text)} hitSlop={8}>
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
  box: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    minHeight: 42,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  input: {
    flexGrow: 1,
    flexBasis: 80,
    minWidth: 80,
    height: 28,
    paddingHorizontal: 4,
    paddingVertical: 0,
    fontSize: 14,
    color: colors.onSurface,
  },
  addText: {
    paddingHorizontal: 4,
    fontSize: 13,
    fontWeight: "700",
    color: colors.roastedBean,
  },
});
