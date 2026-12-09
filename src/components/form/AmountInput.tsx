import { forwardRef } from "react";
import { StyleSheet, TextInput, type StyleProp, type TextStyle } from "react-native";
import { colors } from "../../theme";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  isFocused?: boolean;
  style?: StyleProp<TextStyle>;
};

// Number and unit are typed together, the way they are read: "200g", "大さじ1", "少々".
export const AmountInput = forwardRef<TextInput, Props>(function AmountInput(
  { value, onChangeText, onFocus, onBlur, isFocused = false, style },
  ref
) {
  return (
    <TextInput
      ref={ref}
      style={[styles.input, isFocused && styles.focused, style]}
      value={value}
      onChangeText={onChangeText}
      onFocus={onFocus}
      onBlur={onBlur}
      placeholder="200g、大さじ1"
      placeholderTextColor={colors.outline}
      autoCapitalize="none"
      autoCorrect={false}
    />
  );
});

const styles = StyleSheet.create({
  input: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    fontSize: 14,
    color: colors.onSurface,
  },
  focused: {
    borderColor: colors.dustyRose,
  },
});
