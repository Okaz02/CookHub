import { ScrollView, StyleSheet, View } from "react-native";
import { spacing } from "../../theme";
import type { Recipe } from "../../lib/api-recipe";
import { EmptyState } from "../ui/EmptyState";
import { RecipeCard } from "./RecipeCard";
import { RecipeRow, type RecipeRowOptions } from "./RecipeRow";

const CAROUSEL_CARD_WIDTH = 260;

type Props = {
  recipes: Recipe[];
  layout?: "cards" | "carousel" | "rows";
  emptyMessage?: string;
  // Per-row overrides for the rows layout, e.g. opening the editor instead of the recipe.
  rowOptionsFor?: (recipe: Recipe) => RecipeRowOptions;
};

export function RecipeList({ recipes, layout = "cards", emptyMessage, rowOptionsFor }: Props) {
  if (recipes.length === 0) {
    return emptyMessage ? <EmptyState icon="restaurant">{emptyMessage}</EmptyState> : null;
  }

  if (layout === "rows") {
    return (
      <View style={styles.rows}>
        {recipes.map((recipe) => (
          <RecipeRow key={recipe.id} recipe={recipe} {...rowOptionsFor?.(recipe)} />
        ))}
      </View>
    );
  }

  const recipeCards = recipes.map((recipe) => (
    <RecipeCard key={recipe.id} recipe={recipe} width={layout === "carousel" ? CAROUSEL_CARD_WIDTH : undefined} />
  ));
  if (layout === "carousel") {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards}>
        {recipeCards}
      </ScrollView>
    );
  }
  return <View style={styles.cards}>{recipeCards}</View>;
}

const styles = StyleSheet.create({
  cards: {
    gap: spacing.lg,
  },
  rows: {
    gap: spacing.sm,
  },
});
