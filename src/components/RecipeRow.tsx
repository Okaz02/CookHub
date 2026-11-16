import type { ReactNode } from "react";
import { useRouter } from "expo-router";
import { formatRelativeTime, type Recipe } from "../lib/api-recipe";
import { ListRow, ListThumbnail } from "./ListRow";
import { RecipeBadges } from "./RecipeBadges";

export type RecipeRowOptions = {
  meta?: string;
  trailing?: ReactNode;
  onPress?: () => void;
};

type Props = RecipeRowOptions & { recipe: Recipe };

// Compact recipe row; opens the recipe unless onPress says otherwise.
export function RecipeRow({ recipe, meta, trailing, onPress }: Props) {
  const router = useRouter();
  return (
    <ListRow
      title={recipe.title}
      leading={<ListThumbnail uri={recipe.thumbnail} />}
      meta={meta ?? `♥ ${recipe.stars_count} ・ 更新: ${formatRelativeTime(recipe.updated_at)}`}
      trailing={trailing}
      onPress={onPress ?? (() => router.push(`/tabs/recipe/${recipe.id}`))}
    >
      <RecipeBadges recipe={recipe} />
    </ListRow>
  );
}
