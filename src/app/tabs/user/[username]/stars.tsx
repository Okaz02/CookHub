import { fetchUserRecipesByStars } from "../../../../lib/api-user";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { RecipeRow } from "../../../../components/recipe/RecipeList";
import { EmptyState } from "../../../../components/ui/EmptyState";

export default function Stars() {
  return (
    <ProfileListScreen
      titleFor={() => "いいねが多い順"}
      fetchList={fetchUserRecipesByStars}
      renderRow={(recipe) => <RecipeRow key={recipe.id} recipe={recipe} hasVariantLabel />}
      emptyState={<EmptyState icon="restaurant">まだレシピがありません</EmptyState>}
    />
  );
}
