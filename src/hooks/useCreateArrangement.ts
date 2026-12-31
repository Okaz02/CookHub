import { useState } from "react";
import { useRouter } from "expo-router";
import { toast } from "sonner-native";
import { errorReason } from "../lib/api";
import { forkRecipe, type RecipeId } from "../lib/api-recipe";

export function useCreateArrangement(accessToken: string | null) {
  const router = useRouter();
  const [arrangingRecipeId, setArrangingRecipeId] = useState<RecipeId | null>(null);

  async function createArrangement(recipeId: RecipeId) {
    if (!accessToken) return;
    setArrangingRecipeId(recipeId);
    try {
      const arrangement = await forkRecipe(recipeId, accessToken);
      router.push({ pathname: "/tabs/post/write", params: { id: arrangement.id } });
    } catch (error) {
      toast.error("アレンジを作れませんでした。", { description: errorReason(error) });
    } finally {
      setArrangingRecipeId(null);
    }
  }

  return { createArrangement, arrangingRecipeId };
}
