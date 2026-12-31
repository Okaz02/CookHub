import { useCallback } from "react";
import { useAuth } from "../../../../context/AuthContext";
import type { ListRange } from "../../../../lib/api";
import { fetchUserRecipesByStars } from "../../../../lib/api-user";
import { useUsernameParam } from "../../../../hooks/useUsernameParam";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { RecipeRow } from "../../../../components/recipe/RecipeList";
import { EmptyState } from "../../../../components/ui/EmptyState";

export default function Stars() {
  const username = useUsernameParam();
  const { accessToken } = useAuth();
  const fetchUserRecipeList = useCallback((range: ListRange<"rows">) => fetchUserRecipesByStars(username, range, accessToken), [username, accessToken]);
  return (
    <ProfileListScreen
      title="いいねが多い順"
      fetchList={fetchUserRecipeList}
      renderRow={(recipe) => <RecipeRow key={recipe.id} recipe={recipe} hasVariantLabel />}
      emptyState={<EmptyState icon="restaurant">まだレシピがありません</EmptyState>}
    />
  );
}
