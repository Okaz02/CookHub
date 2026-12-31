import type { Recipe, UserPageList } from "../../lib/api-schema";
import { RecipeRow } from "../recipe/RecipeList";
import { EmptyState } from "../ui/EmptyState";

const PROFILE_STAT_EMPTY_MESSAGE: Record<UserPageList, string> = {
  original_recipes: "まだレシピがありません",
  arrangements: "まだアレンジがありません",
};

export function profileRecipeRows(selectedStat: UserPageList, page: Record<UserPageList, Recipe[]>) {
  const recipeRows = page[selectedStat].map((recipe) => <RecipeRow key={recipe.id} recipe={recipe} />);
  return recipeRows.length > 0 ? recipeRows : [<EmptyState key="empty" icon="restaurant">{PROFILE_STAT_EMPTY_MESSAGE[selectedStat]}</EmptyState>];
}
