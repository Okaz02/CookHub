import { useState } from "react";
import { useController } from "react-hook-form";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../../theme";
import { fetchSetupTagSuggestions } from "../../lib/api-recipe";
import { useSuggestions } from "../../hooks/useSuggestions";
import { Chip } from "../ui/Chip";
import { SuggestionRow } from "../ui/SuggestionRow";

const MAX_TAG_SUGGESTIONS = 10;

type Props = {
  name: string;
  placeholder: string;
};

// Suggestions come from the setup_tags table; typing a new name adds it as a tag.
export function TagInput({ name, placeholder }: Props) {
  const {
    field: { value: selectedTags, onChange: onChangeTags },
  } = useController<Record<string, string[]>>({ name });
  const [typedText, setTypedText] = useState("");
  const trimmedTypedText = typedText.trim();
  const suggestedTags = useSuggestions("tool", trimmedTypedText, (searchText) => fetchSetupTagSuggestions(searchText).then((apiResponse) => apiResponse.data.map((tag) => tag.name)));

  const unselectedSuggestions = suggestedTags.filter((tag) => !selectedTags.includes(tag)).slice(0, MAX_TAG_SUGGESTIONS);

  function addTag(tag: string) {
    const trimmedTag = tag.trim();
    if (trimmedTag && !selectedTags.includes(trimmedTag)) onChangeTags([...selectedTags, trimmedTag]);
    setTypedText("");
  }

  return (
    <View style={styles.container}>
      <View style={styles.box}>
        {selectedTags.map((tag) => (
          <Chip key={tag} label={tag} isSelected icon="close" iconAtEnd onPress={() => onChangeTags(selectedTags.filter((selectedTag) => selectedTag !== tag))} />
        ))}
        <TextInput
          style={styles.input}
          value={typedText}
          onChangeText={setTypedText}
          onSubmitEditing={() => addTag(typedText)}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === "Backspace" && typedText === "" && selectedTags.length > 0) onChangeTags(selectedTags.slice(0, -1));
          }}
          placeholder={selectedTags.length > 0 ? "" : placeholder}
          placeholderTextColor={colors.outline}
          returnKeyType="done"
          submitBehavior="submit"
        />
        {trimmedTypedText ? (
          <Pressable onPress={() => addTag(typedText)} hitSlop={8}>
            <Text style={styles.addText}>追加</Text>
          </Pressable>
        ) : null}
      </View>
      {unselectedSuggestions.length > 0 ? (
        <SuggestionRow>
          {unselectedSuggestions.map((tag) => (
            <Chip key={tag} label={tag} onPress={() => addTag(tag)} />
          ))}
        </SuggestionRow>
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
    gap: 4,
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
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
    fontSize: 12,
    color: colors.onSurface,
  },
  addText: {
    paddingHorizontal: 4,
    fontSize: 11,
    fontWeight: "700",
    color: colors.roastedBean,
  },
});
