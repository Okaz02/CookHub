import { recipesForProfile, type Recipe } from "../lib/api-recipe";
import type { UserSummary } from "../lib/api-user";
import type { ProfileStat } from "./ProfileHeader";
import { RecipeRow } from "./RecipeRow";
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

// A plain call, not a component, so Section can tell when it renders nothing.
function items({ stat, recipes, followers, following }: Props) {
  if (stat === "followers" || stat === "following") {
    const users = stat === "followers" ? followers : following;
    return users.length > 0 ? <UserList users={users} /> : null;
  }
  return recipesForProfile(stat, recipes).map((recipe) => <RecipeRow key={recipe.id} recipe={recipe} />);
}

export function ProfileStatList(props: Props) {
  return (
    <Section title={TITLES[props.stat]} empty={EMPTY[props.stat]}>
      {items(props)}
    </Section>
  );
}
