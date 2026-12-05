import { forwardRef } from "react";
import { StyleSheet, TextInput, type TextInputProps } from "react-native";
import { colors, componentStyles } from "../../theme";

type Props = TextInputProps & {
  // Marks the field red, e.g. a required field left empty.
  error?: boolean;
};

// A TextInput with the app's look and placeholder colour; every other prop passes straight through.
export const TextField = forwardRef<TextInput, Props>(function TextField({ style, error = false, multiline, ...props }, ref) {
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.outline}
      multiline={multiline}
      style={[styles.input, multiline && styles.multiline, error && styles.error, style]}
      {...props}
    />
  );
});

const styles = StyleSheet.create({
  input: componentStyles.input,
  multiline: componentStyles.multiline,
  error: componentStyles.inputError,
});
