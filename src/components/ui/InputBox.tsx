import { useState, type ReactNode, type Ref } from "react";
import { StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from "react-native";
import { colors, componentStyles, spacing, textStyles } from "../../theme";

export type InputBoxProps = Omit<TextInputProps, "style"> & {
  ref?: Ref<TextInput>;
  leading?: ReactNode;
  trailing?: ReactNode;
  hasError?: boolean;
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
};

export function InputBox({ ref, leading, trailing, hasError = false, style, inputStyle, multiline, onFocus, onBlur, ...textInputProps }: InputBoxProps) {
  const [isFocused, setIsFocused] = useState(false);
  return (
    <View style={[styles.box, multiline && styles.multilineBox, isFocused && styles.focused, hasError && styles.error, style]}>
      {leading}
      <TextInput
        ref={ref}
        style={[styles.input, multiline && styles.multilineInput, inputStyle]}
        placeholderTextColor={colors.outline}
        multiline={multiline}
        onFocus={(focusEvent) => {
          setIsFocused(true);
          onFocus?.(focusEvent);
        }}
        onBlur={(blurEvent) => {
          setIsFocused(false);
          onBlur?.(blurEvent);
        }}
        {...textInputProps}
      />
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    ...componentStyles.inputBox,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  multilineBox: {
    ...componentStyles.multiline,
    alignItems: "stretch",
  },
  focused: componentStyles.inputFocused,
  error: componentStyles.inputError,
  input: {
    ...textStyles.input,
    flex: 1,
    alignSelf: "stretch",
    paddingHorizontal: 0,
    paddingVertical: spacing.sm,
  },
  multilineInput: {
    textAlignVertical: "top",
  },
});
