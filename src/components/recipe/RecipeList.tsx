import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { radii, spacing, textStyles } from "../../theme";
import { formatRelativeTime, VARIANT_LABEL, type Recipe } from "../../lib/api-recipe";
import { EmptyState } from "../ui/EmptyState";
import { ListRow } from "../ui/ListRow";
import { PLACEHOLDER_IMAGE, RemoteImage } from "../ui/RemoteImage";
import { RecipeCard } from "./RecipeCard";

const CAROUSEL_CARD_WIDTH = 260;

type Props = {
  recipes: Recipe[];
  layout?: "cards" | "carousel" | "rows";
  emptyMessage?: string;
  rowOptionsFor?: (recipe: Recipe) => { meta: string; trailing: ReactNode };
};

// The title carries the row; everything else shares one quiet line.
function recipeMetaLine(recipe: Recipe): string {
  return [
    recipe.visibility === "private" ? "非公開" : null,
    recipe.is_fork ? VARIANT_LABEL.arrange : null,
    `いいね ${recipe.stars_count}`,
    formatRelativeTime(recipe.updated_at),
  ]
    .filter(Boolean)
    .join(" ・ ");
}

export function RecipeList({ recipes, layout = "cards", emptyMessage, rowOptionsFor }: Props) {
  const router = useRouter();
  if (recipes.length === 0) {
    return emptyMessage ? <EmptyState icon="restaurant">{emptyMessage}</EmptyState> : null;
  }

  if (layout === "rows") {
    return (
      <View style={styles.rows}>
        {recipes.map((recipe) => {
          const rowOptions = rowOptionsFor?.(recipe);
          return (
            <ListRow
              key={recipe.id}
              leading={<RemoteImage uri={recipe.thumbnail} style={styles.thumbnail} placeholder={PLACEHOLDER_IMAGE.recipe} />}
              trailing={rowOptions?.trailing}
              onPress={() => router.push(`/tabs/recipe/${recipe.id}`)}
            >
              <Text style={textStyles.itemTitle} numberOfLines={2}>
                {recipe.title}
              </Text>
              <Text style={textStyles.meta} numberOfLines={2}>
                {rowOptions?.meta ?? recipeMetaLine(recipe)}
              </Text>
            </ListRow>
          );
        })}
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
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: radii.inner,
    borderCurve: "continuous",
  },
});
