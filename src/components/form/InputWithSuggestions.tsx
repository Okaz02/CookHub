import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { spacing } from "../../theme";
import { useDelayedBlur } from "../../hooks/useDelayedBlur";
import { InputBox, type InputBoxProps } from "../ui/InputBox";

type Props = Omit<InputBoxProps, "ref" | "leading" | "hasError" | "inputStyle" | "onFocus" | "onBlur"> & {
  renderSuggestions: (closeSuggestions: () => void) => ReactNode;
};

export function InputWithSuggestions({ renderSuggestions, style, ...inputBoxProps }: Props) {
  const suggestionFocus = useDelayedBlur();
  return (
    <View style={[styles.field, style]}>
      <InputBox onFocus={suggestionFocus.focus} onBlur={suggestionFocus.blurAfterDelay} {...inputBoxProps} />
      {suggestionFocus.isFocused && renderSuggestions(suggestionFocus.clearFocusNow)}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
});
