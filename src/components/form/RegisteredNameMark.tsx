import { StyleSheet, Text } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";

// Names in the food table convert between grams and spoons and count toward salt and 糖質; the author's own do not.
export function RegisteredNameMark({ isRegistered, isInverse = false }: { isRegistered: boolean; isInverse?: boolean }) {
  return isRegistered ? (
    <MaterialIcons name="verified" size={18} color={isInverse ? colors.linenCream : colors.roastedBean} accessibilityLabel="登録済み" />
  ) : (
    <Text style={[styles.own, isInverse && styles.ownInverse]}>独自</Text>
  );
}

const styles = StyleSheet.create({
  own: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outline,
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  ownInverse: {
    borderColor: colors.linenCream,
    color: colors.linenCream,
  },
});
