import type { ReactNode } from "react";
import { useRouter } from "expo-router";
import { formatRelativeTime, VARIANT_LABEL, type Recipe } from "../../lib/api-recipe";
import { ListRow } from "../ui/ListRow";
import { ListThumbnail } from "../ui/ListThumbnail";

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
      title={recipe.title}
      leading={<ListThumbnail uri={recipe.thumbnail} />}
      meta={meta ?? recipeMetaLine(recipe)}
      trailing={trailing}
      onPress={onPress ?? (() => router.push(`/tabs/recipe/${recipe.id}`))}
    />
  );
}
