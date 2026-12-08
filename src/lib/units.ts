import unitConfig from "../config/units.json" with { type: "json" };

export type UnitDefinition = {
  name: string;
  group?: string;
  factor?: number;
  prefix?: boolean;
};

export const UNITS: UnitDefinition[] = unitConfig.units;

const UNIT_BY_NAME = new Map(UNITS.map((unit) => [unit.name, unit]));

export function isKnownUnit(unit: string): boolean {
  return UNIT_BY_NAME.has(unit);
}

// Other spellings of units in the list, the same as the API's: "ml" and "cc" read as "mL".
const UNIT_ALIASES: Record<string, string> = {
  ml: "mL",
  cc: "mL",
  l: "L",
  グラム: "g",
  キロ: "kg",
  大匙: "大さじ",
  小匙: "小さじ",
  cup: "カップ",
  ケ: "個",
  コ: "個",
};

// The unit as listed, or the text unchanged when it is not a known spelling.
function canonicalUnit(unit: string): string {
  if (UNIT_BY_NAME.has(unit)) return unit;
  return UNIT_ALIASES[unit] ?? UNIT_ALIASES[unit.toLowerCase()] ?? unit;
}

export function isLeadingUnit(unit: string): boolean {
  return UNIT_BY_NAME.get(unit)?.prefix === true;
}

const READABLE_FRACTIONS: [number, string][] = [
  [1 / 4, "1/4"],
  [1 / 3, "1/3"],
  [1 / 2, "1/2"],
  [2 / 3, "2/3"],
  [3 / 4, "3/4"],
];

// Two significant digits, so a small amount never rounds down to 0.
const toTwoSignificantDigits = (quantity: number) => String(Number(quantity.toPrecision(2)));

// Spoons and cups read as fractions ("1/2"); metric units as decimals ("0.3").
export function formatQuantity(quantity: number, useFractions = true): string {
  if (quantity >= 10) return String(Math.round(quantity));
  if (!useFractions) return toTwoSignificantDigits(quantity);
  const wholePart = Math.floor(quantity);
  const fractionalPart = quantity - wholePart;
  if (wholePart === 0 && fractionalPart < 0.05) return toTwoSignificantDigits(quantity);
  if (fractionalPart < 0.05) return String(wholePart);
  if (fractionalPart > 0.95) return String(wholePart + 1);
  const matchedFraction = READABLE_FRACTIONS.find(([fractionValue]) => Math.abs(fractionalPart - fractionValue) < 0.05);
  if (matchedFraction) return wholePart > 0 ? `${wholePart}と${matchedFraction[1]}` : matchedFraction[1];
  return toTwoSignificantDigits(quantity);
}

// Ranges ("1〜2") and words ("少々") are not single quantities and stay as written.
export function parseQuantity(amount: number | string | null | undefined): number | null {
  if (typeof amount === "number") return Number.isFinite(amount) ? amount : null;
  const trimmedAmountText = amount?.trim() ?? "";
  let fractionMatch = /^(\d+)と(\d+)\/(\d+)$/.exec(trimmedAmountText);
  if (fractionMatch) return Number(fractionMatch[1]) + Number(fractionMatch[2]) / Number(fractionMatch[3]);
  fractionMatch = /^(\d+)\/(\d+)$/.exec(trimmedAmountText);
  if (fractionMatch) return Number(fractionMatch[1]) / Number(fractionMatch[2]);
  return /^\d+(?:\.\d+)?$/.test(trimmedAmountText) ? Number(trimmedAmountText) : null;
}

const QUANTITY_PATTERN_SOURCE = String.raw`\d+と\d+/\d+|\d+/\d+|\d+(?:\.\d+)?`;
const UNIT_THEN_QUANTITY_PATTERN = new RegExp(String.raw`^(\D+?)\s*(${QUANTITY_PATTERN_SOURCE})$`);
// The unit after a number may not hold digits or start a range, so "1〜2個" stays whole.
const QUANTITY_THEN_UNIT_PATTERN = new RegExp(String.raw`^(${QUANTITY_PATTERN_SOURCE})\s*((?![〜~～-])\D*)$`);

export type AmountParts = { amount: number | null; unit: string | null };

// One field holds both: "大さじ1", "200g", "1と1/2個", "少々". Text that is not a single
// quantity ("1〜2個") is kept whole as the unit so nothing typed is lost.
export function parseAmountText(text: string): AmountParts {
  const normalizedText = text.normalize("NFKC").trim();
  if (!normalizedText) return { amount: null, unit: null };
  const unitFirstMatch = UNIT_THEN_QUANTITY_PATTERN.exec(normalizedText);
  if (unitFirstMatch && isLeadingUnit(canonicalUnit(unitFirstMatch[1].trim()))) {
    return { amount: parseQuantity(unitFirstMatch[2]), unit: canonicalUnit(unitFirstMatch[1].trim()) };
  }
  const quantityFirstMatch = QUANTITY_THEN_UNIT_PATTERN.exec(normalizedText);
  if (quantityFirstMatch) {
    const trailingUnitText = quantityFirstMatch[2].trim();
    return { amount: parseQuantity(quantityFirstMatch[1]), unit: trailingUnitText ? canonicalUnit(trailingUnitText) : null };
  }
  return { amount: null, unit: canonicalUnit(normalizedText) };
}

// Metric units read as decimals; spoons, cups and counts as fractions when they are exact.
export function formatAmountValue(amount: number, unit: string | null): string {
  const isMetricUnit = unit !== null && UNIT_BY_NAME.get(unit)?.factor !== undefined && !isLeadingUnit(unit);
  const wholePart = Math.floor(amount);
  const fractionalPart = amount - wholePart;
  if (isMetricUnit || fractionalPart < 1e-9) return String(amount);
  const matchedFraction = READABLE_FRACTIONS.find(([fractionValue]) => Math.abs(fractionalPart - fractionValue) < 0.006);
  if (!matchedFraction) return String(amount);
  return wholePart > 0 ? `${wholePart}と${matchedFraction[1]}` : matchedFraction[1];
}

export function formatAmountText({ amount, unit }: AmountParts): string {
  if (amount === null) return unit ?? "";
  const quantityText = formatAmountValue(amount, unit);
  if (!unit) return quantityText;
  return isLeadingUnit(unit) ? `${unit}${quantityText}` : `${quantityText}${unit}`;
}

// Picking a unit keeps the number already typed: "200" → "200g", "200g" → "大さじ200".
// Words like "少々" drop the number; an empty unit leaves just the number.
export function amountTextWithUnit(text: string, unit: string): string {
  const { amount } = parseAmountText(text);
  const isWordUnit = UNIT_BY_NAME.get(unit)?.group === "word";
  return formatAmountText({ amount: isWordUnit ? null : amount, unit: unit || null });
}

// The ingredient's weights from the API's food table; null when the food is not known.
export type IngredientWeights = { gramsPerMl?: number | null; gramsPerPiece?: number | null };

const unitNamesInGroup = (group: string) => UNITS.filter((unitDefinition) => unitDefinition.group === group).map((unitDefinition) => unitDefinition.name);

// Units an amount can be shown in. Weight and volume cross only when the ingredient's weight is known;
// nothing is guessed.
export function convertibleUnits(unit: string | null | undefined, { gramsPerMl = null, gramsPerPiece = null }: IngredientWeights = {}): string[] {
  const group = unit ? UNIT_BY_NAME.get(unit)?.group : undefined;
  const weightUnitNames = unitNamesInGroup("weight");
  const volumeUnitNames = gramsPerMl ? unitNamesInGroup("volume") : [];
  if (group === "weight") return [...weightUnitNames, ...volumeUnitNames];
  if (group === "volume") return gramsPerMl ? [...weightUnitNames, ...volumeUnitNames] : unitNamesInGroup("volume");
  if (group === "count" && gramsPerPiece) return [unit!, ...weightUnitNames, ...volumeUnitNames];
  return [];
}

export function convertAmount(
  amount: number | string | null | undefined,
  fromUnit: string,
  toUnit: string,
  { gramsPerMl = null, gramsPerPiece = null }: IngredientWeights = {}
): string | null {
  const quantity = parseQuantity(amount);
  const sourceUnit = UNIT_BY_NAME.get(fromUnit);
  const targetUnit = UNIT_BY_NAME.get(toUnit);
  if (quantity === null || !sourceUnit || !targetUnit) return null;
  if (fromUnit === toUnit) return formatQuantity(quantity, isLeadingUnit(toUnit));

  let milliliters: number | null = null;
  let grams: number | null = null;
  if (sourceUnit.group === "volume") milliliters = quantity * sourceUnit.factor!;
  if (sourceUnit.group === "weight") grams = quantity * sourceUnit.factor!;
  if (sourceUnit.group === "count" && gramsPerPiece) grams = quantity * gramsPerPiece;
  if (grams === null && milliliters !== null && gramsPerMl) grams = milliliters * gramsPerMl;
  if (milliliters === null && grams !== null && gramsPerMl) milliliters = grams / gramsPerMl;

  const amountInBaseUnit = targetUnit.group === "weight" ? grams : targetUnit.group === "volume" ? milliliters : null;
  return amountInBaseUnit === null ? null : formatQuantity(amountInBaseUnit / targetUnit.factor!, isLeadingUnit(toUnit));
}
