import { StyleSheet } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize } from "../../theme";
import { Badge } from "../ui/Badge";

// Names in the food table convert between grams and spoons and count toward salt and 糖質; the author's own do not.
export function RegisteredNameMark({ isRegistered, isInverse = false }: { isRegistered: boolean; isInverse?: boolean }) {
  return isRegistered ? (
    <MaterialIcons name="verified" size={iconSize.sm} color={isInverse ? colors.linenCream : colors.roastedBean} accessibilityLabel="登録済み" />
  ) : (
    <Badge label="独自" variant={isInverse ? "inverse" : "outlined"} style={styles.centered} />
  );
}

const styles = StyleSheet.create({
  centered: {
    alignSelf: "center",
  },
});
