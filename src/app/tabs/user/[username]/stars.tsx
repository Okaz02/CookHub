import { useCallback } from "react";
import { useLocalSearchParams } from "expo-router";
import { useAuth } from "../../../../context/AuthContext";
import { fetchMyRecipes, recipesForProfile } from "../../../../lib/api-recipe";
import { fetchUserRecipes } from "../../../../lib/api-user";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { RecipeList } from "../../../../components/recipe/RecipeList";

// The user's recipes, most liked first. Your own list includes your private recipes.
export default function Stars() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { token, account } = useAuth();
  const isOwnProfile = !!token && account?.username === username;
  const fetchUserRecipeList = useCallback(
    () => (isOwnProfile ? fetchMyRecipes(token!) : fetchUserRecipes(username, token)).then((apiResponse) => apiResponse.data),
    [isOwnProfile, username, token]
  );
  return (
    <ProfileListScreen title="いいねが多い順" fetchList={fetchUserRecipeList}>
      {(recipes) => <RecipeList recipes={recipesForProfile("stars", recipes)} isCompact emptyMessage="まだレシピがありません" />}
    </ProfileListScreen>
  );
}
