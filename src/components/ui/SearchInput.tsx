import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize } from "../../theme";
import { MAX_SEARCH_LENGTH } from "../../lib/form-schemas";
import type { IconName } from "./icons";
import { IconButton } from "./IconButton";
import { InputBox, type InputBoxProps } from "./InputBox";

type Props = Omit<InputBoxProps, "ref" | "leading" | "trailing" | "inputStyle" | "value" | "onChangeText"> & {
  icon: IconName;
  value: string;
  onChangeText: (text: string) => void;
};

export function SearchInput({ icon, value, onChangeText, ...inputBoxProps }: Props) {
  return (
    <InputBox
      leading={<MaterialIcons name={icon} size={iconSize.md} color={colors.outline} />}
      trailing={value ? <IconButton icon="cancel" label="入力を消す" size="sm" onPress={() => onChangeText("")} /> : null}
      value={value}
      onChangeText={onChangeText}
      maxLength={MAX_SEARCH_LENGTH}
      {...inputBoxProps}
    />
  );
}
