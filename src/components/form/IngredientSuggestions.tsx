import { fetchIngredientSuggestions } from "../../lib/api-recipe";
import { useSuggestions } from "../../hooks/useSuggestions";
import { useAuth } from "../../context/AuthContext";
import { Chip } from "../ui/Chip";
import { ChipRow } from "../ui/ChipRow";
import { RegisteredNameMark } from "./RegisteredNameMark";

const MAX_INGREDIENT_SUGGESTIONS = 8;

type Props = {
  name: string;
  onPick: (name: string, isRegistered: boolean) => void;
};

export function IngredientSuggestions({ name, onPick }: Props) {
  const { accessToken } = useAuth();
  const typedName = name.trim();
  const suggestions = useSuggestions(typedName, (searchText) => fetchIngredientSuggestions(searchText, accessToken));
  if (suggestions.length === 0) return null;
  return (
    <ChipRow layout="scroll">
      {suggestions.slice(0, MAX_INGREDIENT_SUGGESTIONS).map((suggestion) => (
        <Chip
          key={suggestion.name}
          label={suggestion.name}
          isSelected={suggestion.name === typedName}
          leading={<RegisteredNameMark isRegistered={suggestion.registered} isInverse={suggestion.name === typedName} />}
          onPress={() => onPick(suggestion.name, suggestion.registered)}
        />
      ))}
    </ChipRow>
  );
}
