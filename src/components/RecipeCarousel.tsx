import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, textStyles } from "../theme";
import type { Recipe } from "../lib/api-recipe";
import { RecipeCard } from "./RecipeCard";

type Props = {
  title: string;
  hint: string;
  recipes: Recipe[];
  empty: string;
};

// A titled, horizontally scrolling row of recipe cards.
export function RecipeCarousel({ title, hint, recipes, empty }: Props) {
  return (
    <View style={styles.section}>
      <View>
        <Text style={textStyles.h2Text}>{title}</Text>
        <Text style={styles.hint}>{hint}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards}>
        {recipes.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} width={260} />
        ))}
      </ScrollView>
      {recipes.length === 0 ? <Text style={styles.empty}>{empty}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  hint: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  cards: {
    gap: 16,
  },
  empty: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
  },
});
