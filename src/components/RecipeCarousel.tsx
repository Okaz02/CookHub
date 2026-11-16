import { StyleSheet, Text, View } from "react-native";
import { colors, textStyles } from "../theme";
import type { Recipe } from "../lib/api-recipe";
import { RecipeList } from "./RecipeList";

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
      <RecipeList recipes={recipes} horizontal empty={empty} />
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
});
