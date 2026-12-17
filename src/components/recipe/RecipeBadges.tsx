import { VARIANT_LABEL, type Recipe, type Variant } from "../../lib/api-recipe";
import { Badge } from "../ui/Badge";
import { ChipRow } from "../ui/ChipRow";

type Props = {
  recipe: Pick<Recipe, "visibility" | "is_fork"> & { variant?: Variant };
};

export function RecipeBadges({ recipe }: Props) {
  const recipeVariant = recipe.variant ?? (recipe.is_fork ? "arrange" : "original");
  if (recipe.visibility !== "private" && recipeVariant === "original") return null;
  return (
    <ChipRow>
      {recipe.visibility === "private" ? <Badge label="非公開" variant="outlined" /> : null}
      {recipeVariant !== "original" ? <Badge label={VARIANT_LABEL[recipeVariant]} variant="soft" /> : null}
    </ChipRow>
  );
}
