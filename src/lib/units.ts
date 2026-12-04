import unitConfig from "../config/units.json" with { type: "json" };

export type UnitDefinition = {
  name: string;
  group?: string;
  factor?: number;
  prefix?: boolean;
};

export const UNITS: UnitDefinition[] = unitConfig.units;

const unitByName = new Map(UNITS.map((unit) => [unit.name, unit]));

export function isKnownUnit(unit: string): boolean {
  return unitByName.has(unit);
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
  if (unitByName.has(unit)) return unit;
  return UNIT_ALIASES[unit] ?? UNIT_ALIASES[unit.toLowerCase()] ?? unit;
}

export function isLeadingUnit(unit: string): boolean {
  return unitByName.get(unit)?.prefix === true;
}

const FRACTIONS: [number, string][] = [
  [1 / 4, "1/4"],
  [1 / 3, "1/3"],
  [1 / 2, "1/2"],
  [2 / 3, "2/3"],
  [3 / 4, "3/4"],
];

// Two significant digits, so a small amount never rounds down to 0.
const significant = (value: number) => String(Number(value.toPrecision(2)));

// Spoons and cups read as fractions ("1/2"); metric units as decimals ("0.3").
export function formatQuantity(value: number, fractions = true): string {
  if (value >= 10) return String(Math.round(value));
  if (!fractions) return significant(value);
  const whole = Math.floor(value);
  const rest = value - whole;
  if (whole === 0 && rest < 0.05) return significant(value);
  if (rest < 0.05) return String(whole);
  if (rest > 0.95) return String(whole + 1);
  const fraction = FRACTIONS.find(([v]) => Math.abs(rest - v) < 0.05);
  if (fraction) return whole > 0 ? `${whole}と${fraction[1]}` : fraction[1];
  return significant(value);
}

// Ranges ("1〜2") and words ("少々") are not single quantities and stay as written.
export function parseQuantity(amount: number | string | null | undefined): number | null {
  if (typeof amount === "number") return Number.isFinite(amount) ? amount : null;
  const text = amount?.trim() ?? "";
  let match = /^(\d+)と(\d+)\/(\d+)$/.exec(text);
  if (match) return Number(match[1]) + Number(match[2]) / Number(match[3]);
  match = /^(\d+)\/(\d+)$/.exec(text);
  if (match) return Number(match[1]) / Number(match[2]);
  return /^\d+(?:\.\d+)?$/.test(text) ? Number(text) : null;
}

const QUANTITY = String.raw`\d+と\d+/\d+|\d+/\d+|\d+(?:\.\d+)?`;
const LEADING = new RegExp(String.raw`^(\D+?)\s*(${QUANTITY})$`);
// The unit after a number may not hold digits or start a range, so "1〜2個" stays whole.
const TRAILING = new RegExp(String.raw`^(${QUANTITY})\s*((?![〜~～-])\D*)$`);

export type AmountParts = { amount: number | null; unit: string | null };

// One field holds both: "大さじ1", "200g", "1と1/2個", "少々". Text that is not a single
// quantity ("1〜2個") is kept whole as the unit so nothing typed is lost.
export function parseAmountText(text: string): AmountParts {
  const value = text.normalize("NFKC").trim();
  if (!value) return { amount: null, unit: null };
  const leading = LEADING.exec(value);
  if (leading && isLeadingUnit(canonicalUnit(leading[1].trim()))) {
    return { amount: parseQuantity(leading[2]), unit: canonicalUnit(leading[1].trim()) };
  }
  const trailing = TRAILING.exec(value);
  if (trailing) {
    const unit = trailing[2].trim();
    return { amount: parseQuantity(trailing[1]), unit: unit ? canonicalUnit(unit) : null };
  }
  return { amount: null, unit: canonicalUnit(value) };
}

// Metric units read as decimals; spoons, cups and counts as fractions when they are exact.
export function formatAmountValue(value: number, unit: string | null): string {
  const metric = unit !== null && unitByName.get(unit)?.factor !== undefined && !isLeadingUnit(unit);
  const whole = Math.floor(value);
  const rest = value - whole;
  if (metric || rest < 1e-9) return String(value);
  const fraction = FRACTIONS.find(([v]) => Math.abs(rest - v) < 0.006);
  if (!fraction) return String(value);
  return whole > 0 ? `${whole}と${fraction[1]}` : fraction[1];
}

export function formatAmountText({ amount, unit }: AmountParts): string {
  if (amount === null) return unit ?? "";
  const quantity = formatAmountValue(amount, unit);
  if (!unit) return quantity;
  return isLeadingUnit(unit) ? `${unit}${quantity}` : `${quantity}${unit}`;
}

// Picking a unit keeps the number already typed: "200" → "200g", "200g" → "大さじ200".
// Words like "少々" drop the number; an empty unit leaves just the number.
export function withUnit(text: string, unit: string): string {
  const { amount } = parseAmountText(text);
  const word = unitByName.get(unit)?.group === "word";
  return formatAmountText({ amount: word ? null : amount, unit: unit || null });
}

// The ingredient's weights from the API's food table; null when the food is not known.
export type Weights = { gramsPerMl?: number | null; gramsPerPiece?: number | null };

const namesOf = (group: string) => UNITS.filter((item) => item.group === group).map((item) => item.name);

// Units an amount can be shown in. Weight and volume cross only when the ingredient's weight is known;
// nothing is guessed.
export function convertibleUnits(unit: string | null | undefined, { gramsPerMl = null, gramsPerPiece = null }: Weights = {}): string[] {
  const group = unit ? unitByName.get(unit)?.group : undefined;
  const weight = namesOf("weight");
  const volume = gramsPerMl ? namesOf("volume") : [];
  if (group === "weight") return [...weight, ...volume];
  if (group === "volume") return gramsPerMl ? [...weight, ...volume] : namesOf("volume");
  if (group === "count" && gramsPerPiece) return [unit!, ...weight, ...volume];
  return [];
}

export function convertAmount(
  amount: number | string | null | undefined,
  from: string,
  to: string,
  { gramsPerMl = null, gramsPerPiece = null }: Weights = {}
): string | null {
  const value = parseQuantity(amount);
  const source = unitByName.get(from);
  const target = unitByName.get(to);
  if (value === null || !source || !target) return null;
  if (from === to) return formatQuantity(value, isLeadingUnit(to));

  let ml: number | null = null;
  let grams: number | null = null;
  if (source.group === "volume") ml = value * source.factor!;
  if (source.group === "weight") grams = value * source.factor!;
  if (source.group === "count" && gramsPerPiece) grams = value * gramsPerPiece;
  if (grams === null && ml !== null && gramsPerMl) grams = ml * gramsPerMl;
  if (ml === null && grams !== null && gramsPerMl) ml = grams / gramsPerMl;

  const base = target.group === "weight" ? grams : target.group === "volume" ? ml : null;
  return base === null ? null : formatQuantity(base / target.factor!, isLeadingUnit(to));
}
