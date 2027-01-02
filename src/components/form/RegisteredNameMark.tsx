import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize } from "@/theme";

// Names in the food table convert between grams and spoons and count toward salt and 糖質.
export function RegisteredNameMark() {
  return <MaterialIcons name="verified" size={iconSize.sm} color={colors.roastedBean} accessibilityLabel="登録済み" />;
}
