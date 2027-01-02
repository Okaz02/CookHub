import { useState, type ReactNode, type Ref } from "react";
import { Platform, StyleSheet, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type TextStyle, type ViewStyle } from "react-native";
import { colors, componentStyles, radii, spacing, textStyles } from "@/theme";

export type InputBoxProps = Omit<TextInputProps, "style"> & {
  ref?: Ref<TextInputInstance>;
  leading?: ReactNode;
  trailing?: ReactNode;
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
};

export function InputBox({ ref, leading, trailing, style, inputStyle, multiline, onFocus, onBlur, ...textInputProps }: InputBoxProps) {
  const [isFocused, setIsFocused] = useState(false);
  return (
    <View style={[styles.box, multiline && styles.multilineBox, isFocused && styles.focused, style]}>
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
  box: componentStyles.inputBox,
  multilineBox: {
    alignItems: "stretch",
    minHeight: 72,
    borderRadius: radii.inner,
    borderCurve: "continuous",
  },
  focused: {
    borderColor: colors.dustyRose,
  },
  input: {
    ...textStyles.input,
    flex: 1,
    minWidth: 0,
    alignSelf: "stretch",
    paddingHorizontal: 0,
    paddingVertical: spacing.sm,
  },
  // Grows with its text, and a single line lies in the middle.
  multilineInput: {
    lineHeight: textStyles.body.lineHeight,
    textAlignVertical: "center",
    ...Platform.select({ web: { fieldSizing: "content", alignContent: "center", wordBreak: "auto-phrase" } as TextStyle }),
  },
});
