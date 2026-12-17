import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { spacing } from "../../theme";
import { useDelayedBlur } from "../../hooks/useDelayedBlur";
import { InputBox, type InputBoxProps } from "../ui/InputBox";

type Props = Omit<InputBoxProps, "style" | "onFocus" | "onBlur"> & {
  renderSuggestions: (closeSuggestions: () => void) => ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function InputWithSuggestions({ renderSuggestions, style, ...inputBoxProps }: Props) {
  const suggestionFocus = useDelayedBlur();
  return (
    <View style={[styles.field, style]}>
      <InputBox onFocus={suggestionFocus.focus} onBlur={suggestionFocus.blurAfterDelay} {...inputBoxProps} />
      {suggestionFocus.isFocused ? renderSuggestions(suggestionFocus.clearFocusNow) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
});
