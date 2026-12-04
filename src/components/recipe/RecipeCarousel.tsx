import { StyleSheet, Text, View } from "react-native";
import { textStyles } from "../../theme";
import type { Recipe } from "../../lib/api-recipe";
import { RecipeList } from "./RecipeList";

type Props = {
  title: string;
  recipes: Recipe[];
  empty: string;
};

// A titled, horizontally scrolling row of recipe cards.
export function RecipeCarousel({ title, recipes, empty }: Props) {
  return (
    <View style={styles.section}>
      <Text style={textStyles.heading}>{title}</Text>
      <RecipeList recipes={recipes} horizontal empty={empty} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  }
});
