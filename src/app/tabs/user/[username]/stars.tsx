import { useCallback } from "react";
import { useLocalSearchParams } from "expo-router";
import { useAuth } from "../../../../context/AuthContext";
import { fetchUserRecipesByStars } from "../../../../lib/api-user";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { RecipeList } from "../../../../components/recipe/RecipeList";

// The user's recipes, most liked first. Your own list includes your private recipes.
export default function Stars() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { accessToken } = useAuth();
  const fetchUserRecipeList = useCallback(
    () => fetchUserRecipesByStars(username, accessToken).then((apiResponse) => apiResponse.data),
    [username, accessToken]
  );
  return (
    <ProfileListScreen title="いいねが多い順" fetchList={fetchUserRecipeList}>
      {(recipes) => <RecipeList recipes={recipes} layout="rows" emptyMessage="まだレシピがありません" />}
    </ProfileListScreen>
  );
}
