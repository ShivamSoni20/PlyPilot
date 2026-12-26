import { compatibility, project, type Project } from "../measurements";

export const units = { inch: 25400, ft: 304800, mm: 1000, cm: 10000 };
export type Unit = keyof typeof units;
export type Settings = {
  length: number | null;
  width: number | null;
  unit: Unit;
  price: number | null;
  kerf: number | null;
  rotate: boolean;
};
export const defaults: Settings = {
  length: 96,
  width: 48,
  unit: "inch",
  price: 2400,
  kerf: 3,
  rotate: false,
};
export const example: Project = {
  unit: "inch",
  material: "plywood",
  thicknessMm: 18,
  requiredPieces: [
    { length: 45, width: 22, quantity: 4 },
    { length: 22, width: 22, quantity: 2 },
  ],
  availableOffcuts: [],
};
export type Size = { w: number; h: number };
export type Item = Size & { id: string; row: number };
export type Job = {
  pieces: Item[];
  stock: Item[];
  sheet: Size;
  kerf: number;
  rotate: boolean;
  price: number | null;
  excluded: string[];
};

function microns(n: number | null, u: Unit, label: string) {
  if (!n || !Number.isFinite(n) || n < 0 || n > 100000)
    throw Error(label + " must be positive and at most 100,000.");
  const result = Math.round(n * units[u]);
  if (result < 1) throw Error(label + " must be at least 0.001 mm.");
  return result;
}
export function convertSize(size: number | null, from: Unit, to: Unit) {
  return size === null
    ? null
    : Number((Math.round(size * units[from]) / units[to]).toFixed(10));
}
export function changeUnit(p: Project, to: Unit): Project {
  const from = p.unit;
  if (!from) return { ...p, unit: to };
  const convert = (r: Project["requiredPieces"][number]) => ({
    ...r,
    length: convertSize(r.length, from, to),
    width: convertSize(r.width, from, to),
  });
  return {
    ...p,
    unit: to,
    requiredPieces: p.requiredPieces.map(convert),
    availableOffcuts: p.availableOffcuts.map((o) =>
      o.unit === undefined ? { ...o, ...convert(o) } : o,
    ),
  };
}

export function prepare(input: Project, s: Settings): Job {
  const result = project.safeParse(input);
  if (!result.success)
    throw Error(
      "Invalid " +
        result.error.issues[0].path.join(".") +
        " – use positive sizes and whole quantities.",
    );
  const p = result.data;
  if (!p.material || !p.unit || !p.thicknessMm)
    throw Error("Confirm material, dimension unit and thickness.");
  if (!p.requiredPieces.length) throw Error("Add a required piece first.");
  if (!Object.hasOwn(units, s.unit) || typeof s.rotate !== "boolean")
    throw Error("Check sheet unit and rotation.");
  const sheet = {
    w: microns(s.length, s.unit, "Sheet length"),
    h: microns(s.width, s.unit, "Sheet width"),
  };
  if (
    s.kerf === null ||
    !Number.isFinite(s.kerf) ||
    s.kerf < 0 ||
    s.kerf > 100000
  )
    throw Error("Kerf must be between 0 and 100,000 mm.");
  const kerf = Math.round(s.kerf * 1000);
  if (s.kerf && !kerf) throw Error("Use zero kerf or at least 0.001 mm.");
  if (
    s.price !== null &&
    (!Number.isFinite(s.price) ||
      s.price < 0 ||
      s.price > 1000000000 ||
      Math.abs(s.price * 100 - Math.round(s.price * 100)) > 0.00002)
  )
    throw Error(
      "Use a price from ₹0 to ₹1 billion with up to two decimals or leave it blank.",
    );
  const price = s.price === null ? null : Math.round(s.price * 100);
  for (const [rows, limit, label] of [
    [p.requiredPieces, 200, "pieces"],
    [p.availableOffcuts, 100, "offcuts"],
  ] as const) {
    if (rows.reduce((sum, row) => sum + (row.quantity ?? 0), 0) > limit)
      throw Error("Limit exceeded. Use at most " + limit + " " + label + ".");
  }
  const pieces: Item[] = [],
    stock: Item[] = [],
    excluded: string[] = [];
  p.requiredPieces.forEach((row, i) => {
    if (!row.quantity) throw Error("Piece " + (i + 1) + " needs a quantity.");
    const w = microns(row.length, p.unit!, "Piece " + (i + 1) + " length");
    const h = microns(row.width, p.unit!, "Piece " + (i + 1) + " width");
    for (let n = 1; n <= row.quantity; n++)
      pieces.push({ id: "P" + (i + 1) + "." + n, row: i + 1, w, h });
  });
  p.availableOffcuts.forEach((o, i) => {
    const label = "Offcut " + (i + 1);
    const unit = o.unit === undefined ? p.unit : o.unit;
    const status = compatibility(p, o);
    if (
      status !== "Compatible" ||
      !unit ||
      !o.quantity ||
      !o.length ||
      !o.width
    ) {
      excluded.push(
        label +
          " · " +
          (status === "Compatible" ? "Missing unit, size or quantity" : status),
      );
      return;
    }
    if (o.length * units[unit] < 0.5 || o.width * units[unit] < 0.5) {
      excluded.push(label + " · Below measurement precision");
      return;
    }
    const w = microns(o.length, unit, label),
      h = microns(o.width, unit, label);
    for (let n = 1; n <= o.quantity; n++)
      stock.push({ id: "O" + (i + 1) + "." + n, row: i + 1, w, h });
  });
  return { sheet, kerf, rotate: s.rotate, price, pieces, stock, excluded };
}
