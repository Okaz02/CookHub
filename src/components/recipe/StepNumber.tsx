import { StyleSheet, View } from "react-native";
import { colors, iconSize, radii } from "../../theme";
import { Text } from "../ui/Text";

export function StepNumber({ number }: { number: number }) {
  return (
    <View style={styles.circle}>
      <Text preset="metaStrong" style={styles.number}>{number}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: iconSize.md,
    height: iconSize.md,
    borderRadius: radii.pill,
    backgroundColor: colors.roastedBean,
    alignItems: "center",
    justifyContent: "center",
  },
  number: {
    color: colors.linenCream,
  },
});
