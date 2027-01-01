import type { Recipe, UserPageList } from "@/lib/api-schema";
import { RecipeRow } from "@/components/recipe/RecipeList";
import { rowsOrEmptyState } from "@/components/ui/EmptyState";

const PROFILE_STAT_EMPTY_MESSAGE: Record<UserPageList, string> = {
  original_recipes: "まだレシピがありません",
  arrangements: "まだアレンジがありません",
};

export function profileRecipeRows(selectedStat: UserPageList, page: Record<UserPageList, Recipe[]>) {
  const recipeRows = page[selectedStat].map((recipe) => <RecipeRow key={recipe.id} recipe={recipe} />);
  return rowsOrEmptyState(recipeRows, "restaurant", PROFILE_STAT_EMPTY_MESSAGE[selectedStat]);
}
