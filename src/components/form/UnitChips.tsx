import { isKnownUnit, parseAmountText, UNITS, amountTextWithUnit } from "../../lib/units";
import { Chip } from "../ui/Chip";
import { SuggestionRow } from "../ui/SuggestionRow";

const COMMON_UNITS = ["g", "大さじ", "小さじ", "個", "mL", "少々", "適量"];

// Units starting with what is typed after the number ("200k" → kg); otherwise the common ones.
function unitsStartingWithTyped(unit: string | null): string[] {
  if (!unit || isKnownUnit(unit)) return [];
  const typedUnitLowercase = unit.toLowerCase();
  return UNITS.map((unitDefinition) => unitDefinition.name).filter((name) => name.toLowerCase().startsWith(typedUnitLowercase));
}

const COMMON_UNITS_FIRST = [...COMMON_UNITS, ...UNITS.map((unitDefinition) => unitDefinition.name).filter((name) => !COMMON_UNITS.includes(name))];

type Props = {
  amountText: string;
  onChangeAmountText: (text: string) => void;
};

// A shortcut for typing the unit; tapping the unit in use again leaves just the number.
export function UnitChips({ amountText, onChangeAmountText }: Props) {
  const { amount, unit } = parseAmountText(amountText);
  // Nothing to put a unit on yet: the chips wait until a number or the start of a unit is typed.
  if (amount === null && unit === null) return null;
  const matchingUnits = unitsStartingWithTyped(unit);
  const unitChoices = matchingUnits.length > 0 ? matchingUnits : COMMON_UNITS_FIRST;
  return (
    <SuggestionRow>
      {unitChoices.map((name) => (
        <Chip key={name} label={name} isSelected={name === unit} onPress={() => onChangeAmountText(amountTextWithUnit(amountText, name === unit ? "" : name))} />
      ))}
    </SuggestionRow>
  );
}
