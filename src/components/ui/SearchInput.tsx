import { Pressable, StyleSheet, Text } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, componentStyles, iconSize, pressedStyles, textStyles } from "../../theme";
import { MAX_SEARCH_LENGTH } from "../../lib/form-schemas";
import type { IconName } from "./icons";
import { IconButton } from "./IconButton";
import { InputBox, type InputBoxProps } from "./InputBox";

type Props = Omit<InputBoxProps, "leading" | "trailing" | "value" | "onChangeText"> & {
  icon: IconName;
  value?: string;
  onChangeText?: (text: string) => void;
  onPress?: () => void;
};

export function SearchInput({ icon, value = "", onChangeText, onPress, placeholder, style, ...inputBoxProps }: Props) {
  const iconNode = <MaterialIcons name={icon} size={iconSize.md} color={colors.outline} />;
  if (onPress) {
    return (
      <Pressable style={({ pressed }) => [componentStyles.inputBox, pressed && pressedStyles.dim, style]} onPress={onPress} accessibilityRole="search">
        {iconNode}
        <Text style={styles.placeholder}>{placeholder}</Text>
      </Pressable>
    );
  }
  return (
    <InputBox
      style={style}
      leading={iconNode}
      trailing={value ? <IconButton icon="cancel" label="入力を消す" size="sm" onPress={() => onChangeText?.("")} /> : null}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      maxLength={MAX_SEARCH_LENGTH}
      {...inputBoxProps}
    />
  );
}

const styles = StyleSheet.create({
  placeholder: {
    ...textStyles.input,
    flex: 1,
    color: colors.outline,
  },
});
