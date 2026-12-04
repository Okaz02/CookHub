import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles } from "../../theme";

type Props = {
  label: string;
  title: string;
  onPress?: () => void;
};

// A link to another recipe that says in words how it relates to this one.
export function LinkedRecipe({ label, title, onPress }: Props) {
  return (
    <Pressable style={styles.row} onPress={onPress} disabled={!onPress} accessibilityRole="link">
      <View style={styles.body}>
        <Text style={textStyles.meta}>{label}</Text>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {onPress ? <MaterialIcons name="chevron-right" size={20} color={colors.outline} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.onSurface,
  },
});
