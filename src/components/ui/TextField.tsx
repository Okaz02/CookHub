import { forwardRef } from "react";
import { StyleSheet, TextInput, type TextInputProps } from "react-native";
import { colors, componentStyles } from "../../theme";

type Props = TextInputProps & {
  // Marks the field red, e.g. a required field left empty.
  hasError?: boolean;
};

// A TextInput with the app's look and placeholder colour; every other prop passes straight through.
export const TextField = forwardRef<TextInput, Props>(function TextField({ style, hasError = false, multiline, ...textInputProps }, ref) {
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.outline}
      multiline={multiline}
      style={[styles.input, multiline && styles.multiline, hasError && styles.error, style]}
      {...textInputProps}
    />
  );
});

const styles = StyleSheet.create({
  input: componentStyles.input,
  multiline: componentStyles.multiline,
  error: componentStyles.inputError,
});
