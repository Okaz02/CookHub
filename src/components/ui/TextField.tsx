import { useController } from "react-hook-form";
import { StyleSheet, TextInput, type TextInputProps } from "react-native";
import { colors, componentStyles } from "../../theme";

type Props = Omit<TextInputProps, "value" | "onChangeText" | "onBlur"> & {
  name: string;
};

// A TextInput with the app's look and placeholder colour; every other prop passes straight through.
export function TextField({ name, style, multiline, ...textInputProps }: Props) {
  const {
    field: { ref, value, onChange, onBlur },
    fieldState: { error },
  } = useController<Record<string, string>>({ name });
  return (
    <TextInput
      ref={ref}
      value={value}
      onChangeText={onChange}
      onBlur={onBlur}
      placeholderTextColor={colors.outline}
      multiline={multiline}
      style={[styles.input, multiline && styles.multiline, error && styles.error, style]}
      {...textInputProps}
    />
  );
}

const styles = StyleSheet.create({
  input: componentStyles.input,
  multiline: componentStyles.multiline,
  error: componentStyles.inputError,
});
