import { recipesForProfile, type Recipe } from "../../lib/api-recipe";
import type { UserSummary } from "../../lib/api-user";
import type { ProfileStat } from "./ProfileHeader";
import { RecipeList } from "../recipe/RecipeList";
import { Section } from "../ui/Section";
import { UserList } from "./UserList";

const TITLES: Record<ProfileStat, string> = {
  recipes: "レシピ",
  arrangements: "アレンジ",
  stars: "いいねが多い順",
  followers: "フォロワー",
  following: "フォロー中",
};

const EMPTY: Record<ProfileStat, string> = {
  recipes: "まだレシピがありません",
  arrangements: "まだアレンジがありません",
  stars: "まだレシピがありません",
  followers: "まだフォロワーはいません",
  following: "まだだれもフォローしていません",
};

type Props = {
  stat: ProfileStat;
  recipes: Recipe[];
  followers: UserSummary[];
  following: UserSummary[];
};

export function ProfileStatList({ stat, recipes, followers, following }: Props) {
  return (
    <Section title={TITLES[stat]}>
      {stat === "followers" || stat === "following" ? (
        <UserList users={stat === "followers" ? followers : following} empty={EMPTY[stat]} />
      ) : (
        <RecipeList recipes={recipesForProfile(stat, recipes)} compact empty={EMPTY[stat]} />
      )}
    </Section>
  );
}
