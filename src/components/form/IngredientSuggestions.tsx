import { useState } from "react";
import { fetchIngredientSuggestions } from "../../lib/api-recipe";
import { useSuggestions } from "../../hooks/useSuggestions";
import { Chip } from "../ui/Chip";
import { ChipRow } from "../ui/ChipRow";
import { RegisteredNameMark } from "./RegisteredNameMark";

const MAX_INGREDIENT_SUGGESTIONS = 8;

type Props = {
  name: string;
  onPick: (name: string, isRegistered: boolean) => void;
};

export function IngredientSuggestions({ name, onPick }: Props) {
  const typedName = name.trim();
  const [registeredNames, setRegisteredNames] = useState<Set<string>>(new Set());
  const suggestions = useSuggestions("ingredient", typedName, (searchText) =>
    fetchIngredientSuggestions(searchText).then((foundIngredients) => {
      setRegisteredNames(new Set(foundIngredients.filter((ingredient) => ingredient.registered).map((ingredient) => ingredient.name)));
      return foundIngredients.map((ingredient) => ingredient.name);
    })
  );
  if (suggestions.length === 0) return null;
  return (
    <ChipRow layout="scroll">
      {suggestions.slice(0, MAX_INGREDIENT_SUGGESTIONS).map((suggestion) => (
        <Chip
          key={suggestion}
          label={suggestion}
          isSelected={suggestion === typedName}
          leading={<RegisteredNameMark isRegistered={registeredNames.has(suggestion)} isInverse={suggestion === typedName} />}
          onPress={() => onPick(suggestion, registeredNames.has(suggestion))}
        />
      ))}
    </ChipRow>
  );
}
