import { expect, it } from "vitest";
import { comparePlans } from "../src/lib/comparison";
import { sampleProject, demoCorrection } from "../src/lib/demo";
import { type Project, merge } from "../src/lib/measurements";
import { optimize } from "../src/lib/planner";
import { defaults, example } from "../src/lib/planner/input";

function snapshot(project: Project, settings = defaults) {
  return { project, settings, plan: optimize(project, settings) };
}
const start = snapshot(example),
  reused = snapshot(sampleProject);
const corrected = snapshot(demoCorrection(sampleProject));
it("explains new reuse and its reversal in actual paise", () => {
  const reuse = comparePlans(start, reused);
  expect(reuse.metrics.purchaseCost).toEqual({ before: 480000, after: 240000 });
  expect(reuse.purchaseDelta).toBe(-240000);
  expect(reuse.metrics.savings.after).toBe(240000);
  expect(reuse.explanations.join(" ")).toMatch(/2 at 22 × 22/);
  const correction = comparePlans(reused, corrected);
  expect(correction).toEqual(comparePlans(reused, corrected));
  expect(correction.metrics.placed).toEqual({ before: 6, after: 6 });
  expect(correction.metrics.sheets).toEqual({ before: 1, after: 2 });
  expect(correction.metrics.offcuts).toEqual({ before: 1, after: 0 });
  expect(correction.purchaseDelta).toBe(240000);
  expect(correction.newlyExcluded[0].reason).toMatch(/12 mm.*18 mm/);
  expect(correction.changes).toHaveLength(1);
  expect(correction.explanations.join(" ")).toContain("₹2,400");
});
it("reports combined changes without inventing a single cause", () => {
  const updated = merge(sampleProject, {
    requiredPieces: [{ index: 0, length: 48, quantity: 6 }],
    availableOffcuts: [{ index: 0, material: "mdf" }],
  });
  const result = comparePlans(
    reused,
    snapshot(updated, { ...defaults, rotate: true, kerf: 4, price: 3100 }),
  );
  const reasons = result.changes.join(" ");
  for (const field of [
    /quantity increased/i,
    /dimensions/i,
    /rotation/i,
    /kerf/i,
    /price/i,
    /mdf/i,
  ])
    expect(reasons).toMatch(field);
  expect(result.newlyExcluded[0].reason).toMatch(/mdf.*plywood/i);
  expect(result.purchaseDelta).toBe(
    result.metrics.purchaseCost.after! - 240000,
  );
});
it("keeps missing prices, incomplete estimates and unavailable baselines distinct", () => {
  const unpriced = comparePlans(
    start,
    snapshot(example, { ...defaults, price: null }),
  );
  expect(unpriced.purchaseDelta).toBeNull();
  expect(unpriced.metrics.savings.after).toBeNull();
  const huge = merge(example, { requiredPieces: [{ index: 0, length: 120 }] });
  const partial = comparePlans(start, snapshot(huge));
  expect(partial.metrics.purchaseCost.after).toBeNull();
  expect(partial.metrics.savings.after).toBeNull();
  expect(partial.explanations.join(" ")).toContain("unplaced");
  const onlyStock = merge(huge, {
    availableOffcuts: [
      { index: 0, length: 150, width: 60, quantity: 2, thicknessMm: 18 },
    ],
  });
  const plan = comparePlans(start, snapshot(onlyStock));
  expect(plan.metrics.savings.after).toBeNull();
  expect(plan.explanations.join(" ")).toMatch(/new.sheet.only/i);
});
it("identifies missing offcut data, quantity decreases and unchanged spending", () => {
  const updated = merge(sampleProject, {
    availableOffcuts: [{ index: 0, length: null }],
    requiredPieces: [{ index: 0, quantity: 3 }],
  });
  const result = comparePlans(reused, snapshot(updated));
  expect(result.newlyExcluded[0].reason).toContain("length");
  expect(result.changes.join(" ")).toMatch(/decreased/);
  expect(comparePlans(start, start).explanations.join(" ")).toMatch(
    /did not change/,
  );
});

it("keeps a confirmed free sheet distinct from an unknown price", () => {
  const free = snapshot(example, { ...defaults, price: 0 });
  expect(comparePlans(start, free).purchaseDelta).toBe(-480000);
  expect(comparePlans(start, free).metrics.purchaseCost.after).toBe(0);
  expect(
    comparePlans(free, snapshot(example, { ...defaults, price: null }))
      .purchaseDelta,
  ).toBeNull();
});
it("the local correction preserves custom quantities and stock dimensions", () => {
  const edited = merge(sampleProject, {
    requiredPieces: [{ index: 1, quantity: 3 }],
    availableOffcuts: [{ index: 0, length: 49 }],
  });
  const after = demoCorrection(edited);
  expect(after.requiredPieces).toEqual(edited.requiredPieces);
  expect(after.availableOffcuts).toEqual([
    { ...edited.availableOffcuts[0], thicknessMm: 12 },
  ]);
  expect(edited.availableOffcuts[0].thicknessMm).toBe(18);
});
