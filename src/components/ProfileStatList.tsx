import type { Recipe } from "../lib/api-recipe";
import type { UserSummary } from "../lib/api-user";
import type { ProfileStat } from "./ProfileHeader";
import { RecipeCard } from "./RecipeCard";
import { Section } from "./Section";
import { UserList } from "./UserList";

const TITLES: Record<ProfileStat, string> = {
  recipes: "レシピ",
  arrangements: "アレンジ",
  stars: "いいねが多い順",
  followers: "フォロワー",
  following: "フォロー中",
};

const EMPTY: Record<ProfileStat, string> = {
  recipes: "まだレシピがありません。",
  arrangements: "まだアレンジがありません。",
  stars: "まだレシピがありません。",
  followers: "まだフォロワーはいません。",
  following: "まだだれもフォローしていません。",
};

type Props = {
  stat: ProfileStat;
  recipes: Recipe[];
  followers: UserSummary[];
  following: UserSummary[];
};

function recipesFor(stat: ProfileStat, recipes: Recipe[]): Recipe[] {
  if (stat === "recipes") return recipes.filter((recipe) => !recipe.is_fork);
  if (stat === "arrangements") return recipes.filter((recipe) => recipe.is_fork);
  return [...recipes].sort((a, b) => b.stars_count - a.stars_count);
}

export function ProfileStatList({ stat, recipes, followers, following }: Props) {
  const users = stat === "followers" ? followers : stat === "following" ? following : null;
  return (
    <Section title={TITLES[stat]} empty={EMPTY[stat]}>
      {users
        ? users.length > 0 && <UserList users={users} />
        : recipesFor(stat, recipes).map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
    </Section>
  );
}
