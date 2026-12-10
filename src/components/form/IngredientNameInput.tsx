import { forwardRef } from "react";
import { StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import { colors } from "../../theme";
import { RegisteredNameMark } from "./RegisteredNameMark";

type Props = {
  value: string;
  isRegistered: boolean;
  onChangeText: (name: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  isFocused?: boolean;
  style?: StyleProp<ViewStyle>;
};

export const IngredientNameInput = forwardRef<TextInput, Props>(function IngredientNameInput(
  { value, isRegistered, onChangeText, onFocus, onBlur, isFocused = false, style },
  ref
) {
  return (
    <View style={[styles.box, isFocused && styles.boxFocused, style]}>
      <TextInput
        ref={ref}
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder="材料名"
        placeholderTextColor={colors.outline}
      />
      {value.trim() ? <RegisteredNameMark isRegistered={isRegistered} /> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  boxFocused: {
    borderColor: colors.dustyRose,
  },
  input: {
    flex: 1,
    minWidth: 24,
    height: "100%",
    fontSize: 14,
    color: colors.onSurface,
  },
});
