import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import { VARIANT_LABEL, type Recipe, type Variant } from "../lib/api-recipe";

type Props = {
  recipe: Pick<Recipe, "visibility" | "is_fork"> & { variant?: Variant };
};

export function RecipeBadges({ recipe }: Props) {
  const variant = recipe.variant ?? (recipe.is_fork ? "arrange" : "original");
  return (
    <View style={styles.row}>
      {recipe.visibility === "private" ? (
        <View style={[styles.badge, styles.private]}>
          <Text style={styles.text}>非公開</Text>
        </View>
      ) : null}
      {variant !== "original" ? (
        <View style={[styles.badge, styles.neutral]}>
          <Text style={styles.text}>{VARIANT_LABEL[variant]}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  private: {
    backgroundColor: colors.surfaceContainerHigh,
    borderColor: colors.outline,
  },
  neutral: {
    backgroundColor: colors.secondaryContainer,
    borderColor: colors.secondaryContainer,
  },
  text: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
});
