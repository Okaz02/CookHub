import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import type { Recipe } from "../lib/api-recipe";
import { RecipeCard } from "./RecipeCard";
import { RecipeRow, type RecipeRowOptions } from "./RecipeRow";

const CARD_WIDTH = 260;
const ROW_WIDTH = 300;

type Props = {
  recipes: Recipe[];
  // Scrolls sideways instead of stacking.
  horizontal?: boolean;
  // One-line rows instead of picture cards.
  compact?: boolean;
  empty?: string;
  // Per-row overrides for compact lists, e.g. opening the editor instead of the recipe.
  rowOptions?: (recipe: Recipe) => RecipeRowOptions;
};

export function RecipeList({ recipes, horizontal = false, compact = false, empty, rowOptions }: Props) {
  if (recipes.length === 0) {
    return empty ? <Text style={styles.empty}>{empty}</Text> : null;
  }

  const items = recipes.map((recipe) =>
    compact ? (
      <View key={recipe.id} style={horizontal ? { width: ROW_WIDTH } : null}>
        <RecipeRow recipe={recipe} {...rowOptions?.(recipe)} />
      </View>
    ) : (
      <RecipeCard key={recipe.id} recipe={recipe} width={horizontal ? CARD_WIDTH : undefined} />
    )
  );

  if (horizontal) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontal}>
        {items}
      </ScrollView>
    );
  }
  return <View style={compact ? styles.compact : styles.vertical}>{items}</View>;
}

const styles = StyleSheet.create({
  horizontal: {
    gap: 16,
  },
  vertical: {
    gap: 16,
  },
  compact: {
    gap: 10,
  },
  empty: {
    paddingVertical: 12,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    color: colors.onSurfaceVariant,
  },
});
