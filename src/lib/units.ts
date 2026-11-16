import unitConfig from "../config/units.json" with { type: "json" };

export type UnitDefinition = {
  name: string;
  group?: string;
  factor?: number;
  prefix?: boolean;
};

export const UNITS: UnitDefinition[] = unitConfig.units;

const unitByName = new Map(UNITS.map((unit) => [unit.name, unit]));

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

// Spoons and cups read as fractions ("1/2"); metric units as decimals ("0.3").
export function formatQuantity(value: number, fractions = true): string {
  if (value >= 10) return String(Math.round(value));
  if (!fractions) return String(Math.round(value * 10) / 10);
  const whole = Math.floor(value);
  const rest = value - whole;
  if (rest < 0.05) return whole > 0 ? String(whole) : String(Math.round(value * 100) / 100);
  if (rest > 0.95) return String(whole + 1);
  const fraction = FRACTIONS.find(([v]) => Math.abs(rest - v) < 0.05);
  if (fraction) return whole > 0 ? `${whole}と${fraction[1]}` : fraction[1];
  return String(Math.round(value * 10) / 10);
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
  if (leading && isLeadingUnit(leading[1].trim())) {
    return { amount: parseQuantity(leading[2]), unit: leading[1].trim() };
  }
  const trailing = TRAILING.exec(value);
  if (trailing) {
    return { amount: parseQuantity(trailing[1]), unit: trailing[2].trim() || null };
  }
  return { amount: null, unit: value };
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

const DENSITIES: { names: string[]; gramsPerMl: number }[] = unitConfig.densities;

// Grams per ml for an ingredient; unknown ones are taken as water, so the result is only a guide.
export function densityOf(ingredient: string): { gramsPerMl: number; known: boolean } {
  const match = DENSITIES.find((entry) => entry.names.some((name) => ingredient.includes(name)));
  return match ? { gramsPerMl: match.gramsPerMl, known: true } : { gramsPerMl: 1, known: false };
}

const MEASURED = new Set(["weight", "volume"]);

// Weights and volumes convert into each other; counts like "個" do not convert.
export function convertibleUnits(unit: string | null | undefined): string[] {
  const group = unit ? unitByName.get(unit)?.group : undefined;
  if (!group || !MEASURED.has(group)) return [];
  return UNITS.filter((item) => item.group && MEASURED.has(item.group)).map((item) => item.name);
}

export type Converted = { text: string; approximate: boolean };

export function convertAmount(
  amount: number | string | null | undefined,
  from: string,
  to: string,
  ingredient = ""
): Converted | null {
  const value = parseQuantity(amount);
  const source = unitByName.get(from);
  const target = unitByName.get(to);
  if (value === null || !source?.factor || !target?.factor || !source.group || !target.group) return null;
  if (!MEASURED.has(source.group) || !MEASURED.has(target.group)) return null;

  let base = value * source.factor;
  let approximate = false;
  if (source.group !== target.group) {
    const density = densityOf(ingredient);
    base = source.group === "volume" ? base * density.gramsPerMl : base / density.gramsPerMl;
    approximate = !density.known;
  }
  return { text: formatQuantity(base / target.factor, isLeadingUnit(to)), approximate };
}
