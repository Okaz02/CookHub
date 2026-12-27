import type { ReactNode } from "react";
import { StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { radii, textStyles } from "../../theme";
import { formatRelativeTime, VARIANT_LABEL, type Recipe } from "../../lib/api-recipe";
import { ListRow } from "../ui/ListRow";
import { PLACEHOLDER_IMAGE, RemoteImage } from "../ui/RemoteImage";

export type RecipeRowOptions = {
  meta?: string;
  trailing?: ReactNode;
  onPress?: () => void;
};

type Props = RecipeRowOptions & { recipe: Recipe };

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

// Compact recipe row; opens the recipe unless onPress says otherwise.
export function RecipeRow({ recipe, meta, trailing, onPress }: Props) {
  const router = useRouter();
  return (
    <ListRow
      leading={<RemoteImage uri={recipe.thumbnail} style={styles.thumbnail} placeholder={PLACEHOLDER_IMAGE.recipe} />}
      trailing={trailing}
      onPress={onPress ?? (() => router.push(`/tabs/recipe/${recipe.id}`))}
    >
      <Text style={textStyles.itemTitle} numberOfLines={2}>
        {recipe.title}
      </Text>
      <Text style={textStyles.meta} numberOfLines={2}>
        {meta ?? recipeMetaLine(recipe)}
      </Text>
    </ListRow>
  );
}

const styles = StyleSheet.create({
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: radii.inner,
    borderCurve: "continuous",
  },
});
