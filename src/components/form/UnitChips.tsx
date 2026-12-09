import { useState } from "react";
import { isKnownUnit, parseAmountText, UNITS, amountTextWithUnit } from "../../lib/units";
import { Chip } from "../ui/Chip";
import { ChipRow } from "../ui/ChipRow";

const COMMON_UNITS = ["g", "大さじ", "小さじ", "個", "mL", "少々", "適量"];

// Units starting with what is typed after the number ("200k" → kg); otherwise the common ones.
function unitsStartingWithTyped(unit: string | null): string[] {
  if (!unit || isKnownUnit(unit)) return [];
  const typedUnitLowercase = unit.toLowerCase();
  return UNITS.map((unitDefinition) => unitDefinition.name).filter((name) => name.toLowerCase().startsWith(typedUnitLowercase));
}

function commonUnitsIncluding(unit: string | null): string[] {
  return unit && isKnownUnit(unit) && !COMMON_UNITS.includes(unit) ? [...COMMON_UNITS, unit] : COMMON_UNITS;
}

type Props = {
  amountText: string;
  onChangeAmountText: (text: string) => void;
  // Called when the list is expanded, so the caller can keep it open after the field blurs.
  onExpand?: () => void;
};

// A shortcut for typing the unit; tapping the unit in use again leaves just the number.
export function UnitChips({ amountText, onChangeAmountText, onExpand }: Props) {
  const [isShowingAllUnits, setIsShowingAllUnits] = useState(false);
  const { amount, unit } = parseAmountText(amountText);
  // Nothing to put a unit on yet: the chips wait until a number or the start of a unit is typed.
  if (amount === null && unit === null) return null;
  const matchingUnits = unitsStartingWithTyped(unit);
  const unitChoices = matchingUnits.length > 0 ? matchingUnits : isShowingAllUnits ? UNITS.map((unitDefinition) => unitDefinition.name) : commonUnitsIncluding(unit);
  return (
    <ChipRow>
      {unitChoices.map((name) => (
        <Chip key={name} label={name} isSelected={name === unit} onPress={() => onChangeAmountText(amountTextWithUnit(amountText, name === unit ? "" : name))} />
      ))}
      {matchingUnits.length === 0 ? (
        <Chip
          label={isShowingAllUnits ? "閉じる" : "ほかの単位"}
          icon={isShowingAllUnits ? "expand-less" : "expand-more"}
          iconAtEnd
          onPress={() => {
            onExpand?.();
            setIsShowingAllUnits((wasShowingAllUnits) => !wasShowingAllUnits);
          }}
        />
      ) : null}
    </ChipRow>
  );
}
