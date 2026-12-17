import { StyleSheet, Text } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles, radii, spacing, iconSize } from "../../theme";

// Names in the food table convert between grams and spoons and count toward salt and 糖質; the author's own do not.
export function RegisteredNameMark({ isRegistered, isInverse = false }: { isRegistered: boolean; isInverse?: boolean }) {
  return isRegistered ? (
    <MaterialIcons name="verified" size={iconSize.sm} color={isInverse ? colors.linenCream : colors.roastedBean} accessibilityLabel="登録済み" />
  ) : (
    <Text style={[styles.own, isInverse && styles.ownInverse]}>独自</Text>
  );
}

const styles = StyleSheet.create({
  own: {
    ...textStyles.meta,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  ownInverse: {
    borderColor: colors.linenCream,
    color: colors.linenCream,
  },
});
