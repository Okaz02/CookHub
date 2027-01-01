import unitConfig from "../config/units.json" with { type: "json" };
import type { WeighedIngredient } from "./api-schema";

type UnitDefinition = {
  name: string;
  group?: string;
  factor?: number;
  prefix?: boolean;
};

const UNITS: UnitDefinition[] = unitConfig.units;

const UNIT_BY_NAME = new Map(UNITS.map((unit) => [unit.name, unit]));

function isLeadingUnit(unit: string): boolean {
  return UNIT_BY_NAME.get(unit)?.prefix === true;
}

const EASY_FRACTIONS: [number, string][] = [
  [1 / 4, "1/4"],
  [1 / 3, "1/3"],
  [1 / 2, "1/2"],
  [2 / 3, "2/3"],
  [3 / 4, "3/4"],
];

const WRITTEN_FRACTIONS: [number, string][] = [
  ...EASY_FRACTIONS,
  [1 / 8, "1/8"],
  [1 / 6, "1/6"],
  [3 / 8, "3/8"],
  [5 / 8, "5/8"],
  [5 / 6, "5/6"],
  [7 / 8, "7/8"],
];

// Two significant digits, so a small amount never rounds down to 0.
const toTwoSignificantDigits = (quantity: number) => String(Number(quantity.toPrecision(2)));

const LARGE_UNIT_FACTOR = 1000;

// Spoons and cups read as fractions ("1/2"); metric units as decimals ("0.3").
function formatQuantity(quantity: number, unit: UnitDefinition): string {
  if (unit.factor === LARGE_UNIT_FACTOR && quantity < 100) return String(Number(quantity.toPrecision(3)));
  if (quantity >= 10) return String(Math.round(quantity));
  if (!isLeadingUnit(unit.name)) return toTwoSignificantDigits(quantity);
  const wholePart = Math.floor(quantity);
  const fractionalPart = quantity - wholePart;
  if (wholePart === 0 && fractionalPart < 0.05) return toTwoSignificantDigits(quantity);
  if (fractionalPart < 0.05) return String(wholePart);
  if (fractionalPart > 0.95) return String(wholePart + 1);
  const matchedFraction = EASY_FRACTIONS.find(([fractionValue]) => Math.abs(fractionalPart - fractionValue) < 0.05);
  if (matchedFraction) return wholePart > 0 ? `${wholePart}と${matchedFraction[1]}` : matchedFraction[1];
  return toTwoSignificantDigits(quantity);
}

// Metric units read as decimals; spoons, cups and counts as fractions when they are exact.
function formatAmountValue(amount: number, unit: string | null): string {
  const isMetricUnit = unit !== null && UNIT_BY_NAME.get(unit)?.factor !== undefined && !isLeadingUnit(unit);
  const wholePart = Math.floor(amount);
  const fractionalPart = amount - wholePart;
  if (isMetricUnit || fractionalPart < 1e-9) return String(amount);
  const matchedFraction = WRITTEN_FRACTIONS.find(([fractionValue]) => Math.abs(fractionalPart - fractionValue) < 0.006);
  if (!matchedFraction) return String(amount);
  return wholePart > 0 ? `${wholePart}と${matchedFraction[1]}` : matchedFraction[1];
}

function joinQuantityAndUnit(quantityText: string, unit: string | null): string {
  if (!unit) return quantityText;
  return isLeadingUnit(unit) ? `${unit}${quantityText}` : `${quantityText}${unit}`;
}

// Same notation as the editor's amount field, so "200g" reads the same everywhere.
export function formatIngredientAmount({ amount, unit }: { amount: number | null; unit: string | null }): string {
  if (amount === null) return unit ?? "";
  return joinQuantityAndUnit(formatAmountValue(amount, unit), unit);
}

const unitNamesInGroup = (group: string) => UNITS.filter((unitDefinition) => unitDefinition.group === group).map((unitDefinition) => unitDefinition.name);

// Units an amount can be shown in. Weight and volume cross only when the ingredient's weight is known;
// nothing is guessed.
export function convertibleUnits({ unit, grams_per_ml: gramsPerMl, grams_per_piece: gramsPerPiece }: WeighedIngredient): string[] {
  const group = unit ? UNIT_BY_NAME.get(unit)?.group : undefined;
  const weightUnitNames = unitNamesInGroup("weight");
  const volumeUnitNames = gramsPerMl ? unitNamesInGroup("volume") : [];
  if (group === "weight") return [...weightUnitNames, ...volumeUnitNames];
  if (group === "volume") return gramsPerMl ? [...weightUnitNames, ...volumeUnitNames] : unitNamesInGroup("volume");
  if (group === "count" && gramsPerPiece) return [unit!, ...weightUnitNames, ...volumeUnitNames];
  return [];
}

export function convertAmount({ amount, unit, grams_per_ml: gramsPerMl, grams_per_piece: gramsPerPiece }: WeighedIngredient, toUnit: string): string | null {
  const sourceUnit = unit ? UNIT_BY_NAME.get(unit) : undefined;
  const targetUnit = UNIT_BY_NAME.get(toUnit);
  if (amount === null || !sourceUnit || !targetUnit) return null;

  let milliliters: number | null = null;
  let grams: number | null = null;
  if (sourceUnit.group === "volume") milliliters = amount * sourceUnit.factor!;
  if (sourceUnit.group === "weight") grams = amount * sourceUnit.factor!;
  if (sourceUnit.group === "count" && gramsPerPiece) grams = amount * gramsPerPiece;
  if (grams === null && milliliters !== null && gramsPerMl) grams = milliliters * gramsPerMl;
  if (milliliters === null && grams !== null && gramsPerMl) milliliters = grams / gramsPerMl;

  let amountInBaseUnit: number | null = null;
  if (targetUnit.group === "weight") amountInBaseUnit = grams;
  if (targetUnit.group === "volume") amountInBaseUnit = milliliters;
  return amountInBaseUnit === null ? null : joinQuantityAndUnit(formatQuantity(amountInBaseUnit / targetUnit.factor!, targetUnit), toUnit);
}
