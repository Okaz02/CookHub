import { recipesForProfile, type Recipe } from "../../lib/api-recipe";
import type { ProfileStat } from "./ProfileHeader";
import { RecipeList } from "../recipe/RecipeList";
import { Section } from "../ui/Section";

const TITLES: Record<ProfileStat, string> = {
  recipes: "レシピ",
  arrangements: "アレンジ",
};

const EMPTY: Record<ProfileStat, string> = {
  recipes: "まだレシピがありません",
  arrangements: "まだアレンジがありません",
};

type Props = {
  stat: ProfileStat;
  recipes: Recipe[];
};

export function ProfileStatList({ stat, recipes }: Props) {
  return (
    <Section title={TITLES[stat]}>
      <RecipeList recipes={recipesForProfile(stat, recipes)} isCompact emptyMessage={EMPTY[stat]} />
    </Section>
  );
}
