import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import type { Recipe } from "../lib/api-recipe";
import type { UserSummary } from "../lib/api-user";
import type { ProfileStat } from "./ProfileHeader";
import { RecipeCard } from "./RecipeCard";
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
  const shown = users ? [] : recipesFor(stat, recipes);
  const isEmpty = users ? users.length === 0 : shown.length === 0;

  return (
    <View style={styles.list}>
      <Text style={styles.title}>{TITLES[stat]}</Text>
      {users ? <UserList users={users} /> : shown.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
      {isEmpty ? <Text style={styles.empty}>{EMPTY[stat]}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  empty: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
    padding: 20,
  },
});
