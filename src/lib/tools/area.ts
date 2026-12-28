/** Land and floor-area unit conversion (exact factors, square feet as the base). */

export const AREA_UNITS = [
  { id: 'sqft', label: 'Square feet', short: 'sq ft', sqft: 1 },
  { id: 'sqm', label: 'Square metres', short: 'sq m', sqft: 10.763910416709722 },
  { id: 'sqyd', label: 'Square yards (gaj)', short: 'sq yd', sqft: 9 },
  { id: 'guntha', label: 'Guntha', short: 'guntha', sqft: 1089 },
  { id: 'acre', label: 'Acre', short: 'acre', sqft: 43560 },
  { id: 'hectare', label: 'Hectare', short: 'ha', sqft: 107639.10416709722 },
] as const;

export type AreaUnitId = (typeof AREA_UNITS)[number]['id'];

export function isAreaUnit(value: string): value is AreaUnitId {
  return AREA_UNITS.some((u) => u.id === value);
}

export function convertArea(value: number, from: AreaUnitId): Record<AreaUnitId, number> {
  const base = AREA_UNITS.find((u) => u.id === from)!.sqft;
  const sqft = (Number.isFinite(value) ? value : 0) * base;
  return Object.fromEntries(AREA_UNITS.map((u) => [u.id, sqft / u.sqft])) as Record<AreaUnitId, number>;
}

/** Readable number: more decimals for small values, Indian digit grouping. */
export function formatAreaValue(n: number): string {
  if (!Number.isFinite(n) || n === 0) return '0';
  const abs = Math.abs(n);
  const digits = abs >= 1000 ? 0 : abs >= 10 ? 2 : abs >= 1 ? 3 : 4;
  return n.toLocaleString('en-IN', { maximumFractionDigits: digits });
}
