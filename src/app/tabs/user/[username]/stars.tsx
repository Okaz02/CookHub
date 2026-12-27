import { useCallback } from "react";
import { useLocalSearchParams } from "expo-router";
import { useAuth } from "../../../../context/AuthContext";
import { fetchUserRecipesByStars } from "../../../../lib/api-user";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { RecipeList } from "../../../../components/recipe/RecipeList";

export default function Stars() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { accessToken } = useAuth();
  const fetchUserRecipeList = useCallback(() => fetchUserRecipesByStars(username, accessToken), [username, accessToken]);
  return (
    <ProfileListScreen title="いいねが多い順" fetchList={fetchUserRecipeList}>
      {(recipes) => <RecipeList recipes={recipes} layout="rows" emptyMessage="まだレシピがありません" />}
    </ProfileListScreen>
  );
}
