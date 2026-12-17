import { StyleSheet, Text, View } from "react-native";
import { colors, iconSize, radii, textStyles } from "../../theme";

export function StepNumber({ number }: { number: number }) {
  return (
    <View style={styles.circle}>
      <Text style={styles.number}>{number}</Text>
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
    ...textStyles.metaStrong,
    color: colors.linenCream,
  },
});
