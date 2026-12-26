import type { Project } from "./measurements";

export const units = { inch: 25400, ft: 304800, mm: 1000, cm: 10000 };
export type Unit = keyof typeof units;

export function convertSize(size: number | null, from: Unit, to: Unit) {
  return size === null
    ? null
    : Number((Math.round(size * units[from]) / units[to]).toFixed(10));
}

export function convertDimensions<T extends Project["requiredPieces"][number]>(
  row: T, from: Unit | null, to: Unit,
): T {
  if (!from || from === to) return row;
  return {
    ...row,
    length: convertSize(row.length, from, to),
    width: convertSize(row.width, from, to),
  };
}

export function changeUnit(p: Project, to: Unit): Project {
  return {
    ...p,
    unit: to,
    requiredPieces: p.requiredPieces.map(r => convertDimensions(r, p.unit, to)),
    availableOffcuts: p.availableOffcuts.map(o =>
      o.unit === undefined ? convertDimensions(o, p.unit, to) : o,
    ),
  };
}
