import { recipesForProfile, type Recipe } from "../../lib/api-recipe";
import type { ProfileStat } from "./ProfileHeader";
import { RecipeList } from "../recipe/RecipeList";
import { Section } from "../ui/Section";

const PROFILE_STAT_TITLE: Record<ProfileStat, string> = {
  recipes: "レシピ",
  arrangements: "アレンジ",
};

const PROFILE_STAT_EMPTY_MESSAGE: Record<ProfileStat, string> = {
  recipes: "まだレシピがありません",
  arrangements: "まだアレンジがありません",
};

type Props = {
  selectedStat: ProfileStat;
  recipes: Recipe[];
};

export function ProfileRecipeSection({ selectedStat, recipes }: Props) {
  return (
    <Section title={PROFILE_STAT_TITLE[selectedStat]}>
      <RecipeList recipes={recipesForProfile(selectedStat, recipes)} isCompact emptyMessage={PROFILE_STAT_EMPTY_MESSAGE[selectedStat]} />
    </Section>
  );
}
