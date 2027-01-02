import { useState } from "react";
import { useRouter } from "expo-router";
import { toast } from "sonner-native";
import { useAuth } from "@/context/AuthContext";
import { errorReason } from "@/lib/api";
import { forkRecipe, type RecipeId } from "@/lib/api-recipe";

export function useCreateArrangement() {
  const accessToken = useAuth().accessToken!;
  const router = useRouter();
  const [arrangingRecipeId, setArrangingRecipeId] = useState<RecipeId | null>(null);

  async function createArrangement(recipeId: RecipeId, commitId?: string) {
    setArrangingRecipeId(recipeId);
    try {
      const arrangement = await forkRecipe(recipeId, accessToken, commitId);
      router.push({ pathname: "/tabs/post/write", params: { id: arrangement.id } }, { withAnchor: true });
    } catch (error) {
      toast.error("アレンジを作れませんでした。", { description: errorReason(error) });
    } finally {
      setArrangingRecipeId(null);
    }
  }

  return { createArrangement, arrangingRecipeId };
}
