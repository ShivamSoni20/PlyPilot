import { expect, it } from "vitest";
import { applyEdit, merge, type Project } from "../src/lib/measurements";
import { optimize } from "../src/lib/planner";
import {
  changeUnit,
  defaults,
  example,
  prepare,
} from "../src/lib/planner/input";
import { verify } from "../src/lib/planner/verify";

const withStock: Project = {
  ...example,
  availableOffcuts: [{ length: 48, width: 24, quantity: 1, thicknessMm: 18 }],
};
const settings = {
  ...defaults,
  unit: "mm" as const,
  length: 100,
  width: 50,
  kerf: 0,
};
const order = (length: number, width: number, quantity = 1): Project => ({
  ...example,
  unit: "mm",
  requiredPieces: [{ length, width, quantity }],
});

it("computes the entire demo including the correction", () => {
  const before = optimize(example, defaults);
  expect(before.chosen).toMatchObject({
    purchased: 2,
    spend: 480000,
    complete: true,
  });
  expect(before.savings).toBe(0);
  const reused = optimize(withStock, defaults);
  expect(reused.chosen).toMatchObject({
    purchased: 1,
    spend: 240000,
    offcuts: 1,
  });
  expect(
    reused.chosen.boards.find((b) => b.row)?.placements.map((p) => p.id),
  ).toEqual(["P2.1", "P2.2"]);
  expect(reused.savings).toBe(240000);
  const corrected = applyEdit(
    { previous: withStock, text: "Arre purana wala 18 mm nahi, 12 mm ka hai." },
    { thicknessMm: 12, availableOffcuts: [{ index: 0, thicknessMm: 12 }] },
  );
  const after = optimize(corrected, defaults);
  expect(after.chosen).toMatchObject({
    purchased: 2,
    spend: 480000,
    offcuts: 0,
  });
  expect(after.savings).toBe(0);
  expect(after.skipped.join()).toContain("12 mm");
  for (const { chosen } of [before, reused, after]) {
    expect(
      new Set(chosen.boards.flatMap((b) => b.placements.map((p) => p.id))).size,
    ).toBe(6);
    expect(chosen.usedArea).toBe(4928n * 25400n * 25400n);
  }
});
it("converts shared and independent offcut sizes without changing the layout", () => {
  for (const unit of ["mm", "ft", "cm", "inch"] as const) {
    expect(optimize(changeUnit(withStock, unit), defaults)).toEqual(
      optimize(withStock, defaults),
    );
  }
  const explicit = merge(withStock, {
    availableOffcuts: [{ index: 0, length: 1219.2, width: 609.6, unit: "mm" }],
  });
  expect(optimize(explicit, defaults)).toEqual(optimize(withStock, defaults));
});
it("charges one kerf between neighbors and no outer margin", () => {
  expect(optimize(order(50, 50, 2), settings).chosen.purchased).toBe(1);
  expect(
    optimize(order(50, 50, 2), { ...settings, kerf: 3 }).chosen.purchased,
  ).toBe(2);
  expect(
    optimize(order(100, 50), { ...settings, kerf: 3 }).chosen.remainingArea,
  ).toBe(0n);
});
it("requires explicit rotation", () => {
  const s = { ...settings, width: 70 };
  expect(optimize(order(60, 90), s).chosen.complete).toBe(false);
  expect(
    optimize(order(60, 90), { ...s, rotate: true }).chosen.boards[0]
      .placements[0].rotated,
  ).toBe(true);
});
it("tries a rotated first cut even when the original orientation fits", () => {
  const job = order(60, 40, 2);
  const sheet = { ...settings, length: 80, width: 60 };
  expect(optimize(job, sheet).chosen.purchased).toBe(2);
  const plan = optimize(job, { ...sheet, rotate: true });
  expect(plan.chosen.purchased).toBe(1);
  expect(plan.chosen.boards[0].placements.map(p => p.rotated)).toEqual([true, true]);
  expect(plan.chosen.remainingArea).toBe(0n);
});

it("keeps untouched dimensions when correcting one size in another unit", () => {
  const changed = applyEdit(
    { previous: withStock, text: "Change the first length to 1100 mm. Use mm for the job." },
    { unit: "mm", requiredPieces: [{ index: 0, length: 1100 }] },
  );
  const expected = changeUnit(withStock, "mm");
  expected.requiredPieces[0].length = 1100;
  expect(changed).toEqual(expected);
  expect(withStock.requiredPieces[0].length).toBe(45);
});

it("converts an edited offcut's other dimension when giving it a separate unit", () => {
  const updated = merge(withStock, {
    availableOffcuts: [{ index: 0, unit: "mm", width: 600 }],
  });
  expect(updated.availableOffcuts[0]).toMatchObject({length:1219.2, width:600, unit:"mm"});
  expect(updated.requiredPieces).toEqual(withStock.requiredPieces);
});

it("preserves explicitly measured stock and unknown sizes on a shared unit edit", () => {
  const manual = merge(withStock, {
    availableOffcuts: [{ index: 0, unit: "cm", length: 122, width: 61 }],
    requiredPieces: [{ index: 1, width: null }],
  });
  const edited = merge(manual, { unit: "ft" });
  expect(edited.availableOffcuts).toEqual(manual.availableOffcuts);
  expect(edited.requiredPieces[1].width).toBeNull();
  expect(edited.thicknessMm).toEqual(manual.thicknessMm);
  expect(edited.requiredPieces[0].length).toBe(3.75);
});

it("uses the same rotation search for a finite offcut and a paid sheet", () => {
  const job = {
    ...order(60, 40, 2),
    availableOffcuts: [{length:80,width:60,quantity:1,thicknessMm:18}],
  };
  const sheet = { ...settings, length: 80, width: 60, rotate: true };
  const plan = optimize(job, sheet);
  expect(plan.baseline.purchased).toBe(1);
  expect(plan.chosen).toMatchObject({complete:true,purchased:0,offcuts:1});
  expect(plan.savings).toBe(plan.baseline.spend);
  expect(plan).toEqual(optimize(job,sheet));
});
it("never duplicates a finite offcut and prefers an equal sheet count without offcuts", () => {
  const p = {
    ...order(50, 50, 2),
    availableOffcuts: [{ length: 50, width: 50, quantity: 1, thicknessMm: 18 }],
  };
  expect(optimize(p, settings).chosen.offcuts).toBe(0);
  const small = { ...settings, length: 50 };
  expect(optimize(p, small).chosen).toMatchObject({ purchased: 1, offcuts: 1 });
  expect(
    optimize({ ...p, requiredPieces: order(50, 50).requiredPieces }, small)
      .chosen.purchased,
  ).toBe(0);
});
it("shows stock-only feasibility and no false savings", () => {
  const p = {
    ...order(150, 50),
    availableOffcuts: [
      { length: 150, width: 50, quantity: 1, thicknessMm: 18 },
    ],
  };
  const result = optimize(p, settings);
  expect(result.baseline.complete).toBe(false);
  expect(result.chosen.spend).toBe(0);
  expect(result.savings).toBeNull();
  const partial = optimize(order(150, 50), settings);
  expect(partial.chosen.spend).toBeNull();
  expect(partial.savings).toBeNull();
  expect(partial.chosen.unplaced[0].id).toBe("P1.1");
});
it("distinguishes free and unpriced sheets", () => {
  expect(optimize(example, { ...defaults, price: 0 }).chosen.spend).toBe(0);
  expect(
    optimize(example, { ...defaults, price: null }).chosen.spend,
  ).toBeNull();
});
it.each([
  { price: -1 },
  { price: NaN },
  { kerf: -1 },
  { length: 0 },
  { width: Infinity },
  { kerf: null },
])("rejects %j", (bad) => {
  expect(() => optimize(example, { ...defaults, ...bad })).toThrow();
});
it("rejects invalid orders before expanding and excludes unknown stock", () => {
  expect(() => optimize(order(20, 10, 201), settings)).toThrow(/200/);
  expect(() => optimize(order(20, 10, 1.2), settings)).toThrow();
  expect(() => optimize({ ...example, unit: null }, settings)).toThrow(/unit/);
  expect(() =>
    optimize(
      merge(withStock, { availableOffcuts: [{ index: 0, quantity: 101 }] }),
      defaults,
    ),
  ).toThrow(/100/);
  for (const fields of [
    { material: null },
    { unit: null },
    { material: "mdf" },
    { length: null },
    { thicknessMm: null },
  ]) {
    expect(
      optimize(
        merge(withStock, { availableOffcuts: [{ index: 0, ...fields }] }),
        defaults,
      ).skipped,
    ).toHaveLength(1);
  }
});
it("validates stable results and rejects corrupted placements", () => {
  const job = prepare(withStock, defaults);
  const plan = optimize(withStock, defaults);
  expect(plan).toEqual(optimize(withStock, defaults));
  const board = plan.chosen.boards.find((b) => b.row)!;
  const a = board.placements[0],
    b = board.placements[1];
  for (const bad of [
    { id: a.id },
    { w: 12 },
    { x: a.w },
    { x: -2 },
    { rotated: true },
    { x: board.w },
  ]) {
    const old = { ...b };
    Object.assign(b, bad);
    expect(() => verify(job, plan.chosen)).toThrow();
    Object.assign(b, old);
  }
  plan.chosen.boards.push(board);
  expect(() => verify(job, plan.chosen)).toThrow();
});
it("measures a maximum-count job", () => {
  const start = performance.now();
  const result = optimize(
    {
      ...order(100, 50, 200),
      availableOffcuts: [
        { length: 100, width: 50, quantity: 100, thicknessMm: 18 },
      ],
    },
    settings,
  );
  expect(result.chosen.purchased).toBe(100);
  console.info(
    "200 pieces, 100 offcuts:",
    Math.round(performance.now() - start),
    "ms",
  );
});
