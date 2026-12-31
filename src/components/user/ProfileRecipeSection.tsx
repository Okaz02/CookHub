import type { Recipe } from "../../lib/api-recipe";
import type { ProfileStat } from "./ProfileHeader";
import { RecipeRow } from "../recipe/RecipeList";
import { EmptyState } from "../ui/EmptyState";
import { Section } from "../ui/Section";

const PROFILE_STAT_TITLE: Record<ProfileStat, string> = {
  original_recipes: "レシピ",
  arrangements: "アレンジ",
};

const PROFILE_STAT_EMPTY_MESSAGE: Record<ProfileStat, string> = {
  original_recipes: "まだレシピがありません",
  arrangements: "まだアレンジがありません",
};

export function profileRecipeRows(selectedStat: ProfileStat, page: Record<ProfileStat, Recipe[]>) {
  const recipeRows = page[selectedStat].map((recipe) => <RecipeRow key={recipe.id} recipe={recipe} />);
  return [
    <Section key="heading" title={PROFILE_STAT_TITLE[selectedStat]} />,
    ...(recipeRows.length > 0 ? recipeRows : [<EmptyState key="empty" icon="restaurant">{PROFILE_STAT_EMPTY_MESSAGE[selectedStat]}</EmptyState>]),
  ];
}
