import { useController } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { controlHeight, radii, spacing, textStyles } from "@/theme";
import { fetchSetupTagSuggestions } from "@/lib/api-recipe";
import { MAX_TOOL_NAME_LENGTH, MAX_TOOLS } from "@/lib/form-schemas";
import { addTool } from "@/lib/recipe-format";
import { useSuggestions } from "@/hooks/useSuggestions";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { InputBox } from "@/components/ui/InputBox";
import { ChipRow } from "@/components/ui/ChipRow";

const MAX_TAG_SUGGESTIONS = 10;

type Props = {
  typedText: string;
  onChangeTypedText: (typedText: string) => void;
  placeholder: string;
};

export function TagInput({ typedText, onChangeTypedText, placeholder }: Props) {
  const {
    field: { value: selectedTags, onChange: onChangeTags },
  } = useController<Record<string, string[]>>({ name: "tools" });
  const { accessToken } = useAuth();
  const trimmedTypedText = typedText.trim();
  const suggestedTags = useSuggestions(
    trimmedTypedText,
    (searchText) => fetchSetupTagSuggestions(searchText, accessToken).then((tags) => tags.map((tag) => tag.name)),
    (error) => console.warn("候補を読み込めませんでした。", error)
  );

  const isFull = selectedTags.length >= MAX_TOOLS;
  const unselectedSuggestions = isFull || !suggestedTags ? [] : suggestedTags.filter((tag) => !selectedTags.includes(tag)).slice(0, MAX_TAG_SUGGESTIONS);

  let shownPlaceholder = placeholder;
  if (selectedTags.length > 0) shownPlaceholder = "";
  if (isFull) shownPlaceholder = `${MAX_TOOLS}個まで`;

  function addTag(tag: string) {
    onChangeTags(addTool(selectedTags, tag));
    onChangeTypedText("");
  }

  return (
    <View style={styles.container}>
      <InputBox
        style={styles.box}
        inputStyle={[styles.input, { flexBasis: (typedText.length + 2) * textStyles.input.fontSize }]}
        leading={selectedTags.map((tag) => (
          <Chip key={tag} label={tag} isSelected trailingIcon="close" onPress={() => onChangeTags(selectedTags.filter((selectedTag) => selectedTag !== tag))} />
        ))}
        trailing={trimmedTypedText ? <Button label="追加" variant="text" size="sm" onPress={() => addTag(typedText)} /> : null}
        value={typedText}
        onChangeText={onChangeTypedText}
        onSubmitEditing={() => addTag(typedText)}
        onKeyPress={({ nativeEvent }) => {
          if (nativeEvent.key === "Backspace" && typedText === "" && selectedTags.length > 0) onChangeTags(selectedTags.slice(0, -1));
        }}
        placeholder={shownPlaceholder}
        editable={!isFull}
        maxLength={MAX_TOOL_NAME_LENGTH}
        returnKeyType="done"
        submitBehavior="submit"
      />
      {unselectedSuggestions.length > 0 && (
        <ChipRow layout="scroll">
          {unselectedSuggestions.map((tag) => (
            <Chip key={tag} label={tag} onPress={() => addTag(tag)} />
          ))}
        </ChipRow>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  box: {
    flexWrap: "wrap",
    paddingVertical: spacing.xs,
    borderRadius: radii.inner,
    borderCurve: "continuous",
  },
  input: {
    height: controlHeight.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 0,
  },
});
