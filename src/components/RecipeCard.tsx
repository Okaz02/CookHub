import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, textStyles } from "../theme";
import { formatRelativeTime, type Recipe } from "../lib/api-recipe";
import { Avatar } from "./Avatar";
import { RecipeBadges } from "./RecipeBadges";

type Props = {
  recipe: Recipe;
  width?: number;
};

export function RecipeCard({ recipe, width }: Props) {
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
        <Text style={textStyles.h3Text} numberOfLines={2}>
          {recipe.title}
        </Text>
        <RecipeBadges recipe={recipe} />
        <View style={styles.meta}>
          <Avatar user={recipe.owner} size={20} />
          <Text style={styles.metaText} numberOfLines={1}>
            {recipe.owner.username} ・ ♥ {recipe.stars_count} ・ {formatRelativeTime(recipe.updated_at)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: 20,
    backgroundColor: colors.surfaceContainerLow,
  },
  image: {
    height: 180,
  },
  imagePlaceholder: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  body: {
    gap: 8,
    padding: 16,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaText: {
    flex: 1,
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
});
