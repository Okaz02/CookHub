import { ScrollView, StyleSheet, View } from "react-native";
import { spacing } from "../../theme";
import type { Recipe } from "../../lib/api-recipe";
import { EmptyState } from "../ui/EmptyState";
import { RecipeCard } from "./RecipeCard";
import { RecipeRow, type RecipeRowOptions } from "./RecipeRow";

const CARD_WIDTH = 260;
const ROW_WIDTH = 300;

type Props = {
  recipes: Recipe[];
  // Scrolls sideways instead of stacking.
  isHorizontal?: boolean;
  // One-line rows instead of picture cards.
  isCompact?: boolean;
  emptyMessage?: string;
  // Per-row overrides for compact lists, e.g. opening the editor instead of the recipe.
  rowOptionsFor?: (recipe: Recipe) => RecipeRowOptions;
};

export function RecipeList({ recipes, isHorizontal = false, isCompact = false, emptyMessage, rowOptionsFor }: Props) {
  if (recipes.length === 0) {
    return emptyMessage ? <EmptyState icon="restaurant">{emptyMessage}</EmptyState> : null;
  }

  const recipeItems = recipes.map((recipe) =>
    isCompact ? (
      <View key={recipe.id} style={isHorizontal ? { width: ROW_WIDTH } : null}>
        <RecipeRow recipe={recipe} {...rowOptionsFor?.(recipe)} />
      </View>
    ) : (
      <RecipeCard key={recipe.id} recipe={recipe} width={isHorizontal ? CARD_WIDTH : undefined} />
    )
  );

  if (isHorizontal) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontal}>
        {recipeItems}
      </ScrollView>
    );
  }
  return <View style={isCompact ? styles.compact : styles.vertical}>{recipeItems}</View>;
}

const styles = StyleSheet.create({
  horizontal: {
    gap: spacing.lg,
  },
  vertical: {
    gap: spacing.lg,
  },
  compact: {
    gap: spacing.sm,
  },
});
