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
function formatAmountValue(value: number, unit: string | null): string {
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

// Puts `unit` on whatever quantity has been typed so far.
export function withUnit(text: string, unit: string): string {
  const { amount } = parseAmountText(text);
  return formatAmountText({ amount, unit });
}

export function unitSuggestions(text: string): string[] {
  const { amount, unit } = parseAmountText(text);
  const typed = amount === null ? text.trim() : (unit ?? "");
  return UNITS.map((item) => item.name).filter((name) => name !== typed && name.includes(typed));
}

export function convertibleUnits(unit: string | null | undefined): string[] {
  const group = unit ? unitByName.get(unit)?.group : undefined;
  if (!group) return [];
  return UNITS.filter((item) => item.group === group).map((item) => item.name);
}

export function convertAmount(amount: number | string | null | undefined, from: string, to: string): string | null {
  const value = parseQuantity(amount);
  const fromFactor = unitByName.get(from)?.factor;
  const toFactor = unitByName.get(to)?.factor;
  if (value === null || !fromFactor || !toFactor || unitByName.get(from)?.group !== unitByName.get(to)?.group) return null;
  return formatQuantity((value * fromFactor) / toFactor, isLeadingUnit(to));
}

export function nextUnit(original: string, current: string): string {
  const units = convertibleUnits(original);
  return units[(units.indexOf(current) + 1) % units.length] ?? original;
}
