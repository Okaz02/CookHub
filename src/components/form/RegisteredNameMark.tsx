import { StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize } from "@/theme";
import { Badge } from "@/components/ui/Badge";

// Names in the food table convert between grams and spoons and count toward salt and 糖質; the author's own do only when part of the name matches one.
export function RegisteredNameMark({ isRegistered }: { isRegistered: boolean }) {
  if (!isRegistered) {
    return (
      <View style={styles.centered}>
        <Badge label="独自" variant="outlined" />
      </View>
    );
  }
  return <MaterialIcons name="verified" size={iconSize.sm} color={colors.roastedBean} accessibilityLabel="登録済み" />;
}

const styles = StyleSheet.create({
  centered: {
    alignSelf: "center",
  },
});
