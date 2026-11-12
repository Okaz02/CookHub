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
