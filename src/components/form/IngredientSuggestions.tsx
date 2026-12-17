import { fetchIngredientSuggestions } from "../../lib/api-recipe";
import { useSuggestions } from "../../hooks/useSuggestions";
import { Chip } from "../ui/Chip";
import { SuggestionRow } from "../ui/SuggestionRow";
import { RegisteredNameMark } from "./RegisteredNameMark";

const MAX_INGREDIENT_SUGGESTIONS = 8;

type Props = {
  name: string;
  registeredNames: Set<string>;
  onPick: (name: string) => void;
  onFindRegisteredNames: (registeredNames: string[]) => void;
};

// Names from the food table and from other recipes; names in the table are marked.
export function IngredientSuggestions({ name, registeredNames, onPick, onFindRegisteredNames }: Props) {
  const typedName = name.trim();
  const suggestions = useSuggestions("ingredient", typedName, (searchText) =>
    fetchIngredientSuggestions(searchText).then((apiResponse) => {
      onFindRegisteredNames(apiResponse.data.filter((suggestion) => suggestion.registered).map((suggestion) => suggestion.name));
      return apiResponse.data.map((suggestion) => suggestion.name);
    })
  );
  if (suggestions.length === 0) return null;
  return (
    <SuggestionRow>
      {suggestions.slice(0, MAX_INGREDIENT_SUGGESTIONS).map((suggestion) => (
        <Chip
          key={suggestion}
          label={suggestion}
          isSelected={suggestion === typedName}
          leading={<RegisteredNameMark isRegistered={registeredNames.has(suggestion)} isInverse={suggestion === typedName} />}
          onPress={() => onPick(suggestion)}
        />
      ))}
    </SuggestionRow>
  );
}
