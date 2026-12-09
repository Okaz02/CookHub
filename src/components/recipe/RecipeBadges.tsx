import { VARIANT_LABEL, type Recipe, type Variant } from "../../lib/api-recipe";
import { Badge } from "../ui/Badge";
import { ChipRow } from "../ui/ChipRow";

type Props = {
  recipe: Pick<Recipe, "visibility" | "is_fork"> & { variant?: Variant };
};

export function RecipeBadges({ recipe }: Props) {
  const variant = recipe.variant ?? (recipe.is_fork ? "arrange" : "original");
  if (recipe.visibility !== "private" && variant === "original") return null;
  return (
    <ChipRow>
      {recipe.visibility === "private" ? <Badge label="非公開" tone="outlined" /> : null}
      {variant !== "original" ? <Badge label={VARIANT_LABEL[variant]} tone="soft" /> : null}
    </ChipRow>
  );
}
