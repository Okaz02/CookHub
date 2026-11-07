import type { ReactNode } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, textStyles } from "../theme";
import type { Recipe } from "../lib/api-recipe";

type Props = {
  recipe: Recipe;
  width?: number;
  children?: ReactNode;
};

export function RecipeCard({ recipe, width, children }: Props) {
  const router = useRouter();

  return (
    <Pressable
      style={[styles.card, width !== undefined && { width }]}
      onPress={() => router.push(`/tabs/recipe/${recipe.id}`)}
    >
      {recipe.thumbnail ? (
        <Image style={styles.image} source={{ uri: recipe.thumbnail }} />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]} />
      )}
      <View style={styles.body}>
        <Text style={textStyles.h3Text}>{recipe.title}</Text>
        {children}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primary,
    height: 350,
    overflow: "hidden",
    borderRadius: 20,
  },
  image: {
    height: 200,
  },
  imagePlaceholder: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  body: {
    flex: 1,
    gap: 6,
    padding: 20,
    backgroundColor: colors.surfaceContainerLow,
  },
});
