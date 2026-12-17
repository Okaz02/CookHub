import { useState } from "react";
import { useController } from "react-hook-form";
import { StyleSheet, TextInput, View } from "react-native";
import { colors, controlHeight, textStyles, componentStyles, radii, spacing } from "../../theme";
import { fetchSetupTagSuggestions } from "../../lib/api-recipe";
import { useSuggestions } from "../../hooks/useSuggestions";
import { Button } from "../ui/Button";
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
          <Chip key={tag} label={tag} isSelected trailingIcon="close" onPress={() => onChangeTags(selectedTags.filter((selectedTag) => selectedTag !== tag))} />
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
        {trimmedTypedText ? <Button label="追加" variant="text" size="sm" onPress={() => addTag(typedText)} /> : null}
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
    gap: spacing.sm,
  },
  box: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.xs,
    ...componentStyles.inputBox,
    paddingVertical: spacing.xs,
    borderRadius: radii.inner,
  },
  input: {
    ...textStyles.input,
    flexGrow: 1,
    flexBasis: 80,
    minWidth: 80,
    height: controlHeight.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 0,
  },
});
