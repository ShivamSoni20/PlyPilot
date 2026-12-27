import type { Project } from "./measurements";
import type { Estimate } from "./planner";
import { prepare, type Settings, type Size } from "./planner/input";
import { units, type Unit } from "./units";

export type ComparisonSnapshot = {
  project: Project;
  settings: Settings;
  plan: Estimate;
};

type Pair<T> = { before: T; after: T };
type Metrics = {
  sheets: Pair<number>;
  offcuts: Pair<number>;
  purchaseCost: Pair<number | null>;
  savings: Pair<number | null>;
  utilization: Pair<number>;
  placed: Pair<number>;
};
type Exclusion = { label: string; reason: string };
export type PlanComparison = {
  metrics: Metrics;
  purchaseDelta: number | null;
  changes: string[];
  newlyExcluded: Exclusion[];
  explanations: string[];
};

type Piece = Project["requiredPieces"][number];
type Offcut = Project["availableOffcuts"][number];
type Shape = Pick<Piece, "length" | "width">;
type RowPair = { before: number | null; after: number | null };

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export function formatMoney(paise: number) {
  return currency.format(paise / 100);
}

function measure(n: number | null) {
  return n === null ? "unknown" : String(Number(n.toFixed(10)));
}

function dimensions(shape: Shape, unit: Unit | null) {
  return `${measure(shape.length)} × ${measure(shape.width)}${unit ? ` ${unit}` : ""}`;
}

function microns(n: number | null, unit: Unit | null) {
  return n === null || !unit ? n : Math.round(n * units[unit]);
}

function sameDimensions(
  a: Shape,
  unitA: Unit | null,
  b: Shape,
  unitB: Unit | null,
) {
  return (
    Boolean(unitA) === Boolean(unitB) &&
    microns(a.length, unitA) === microns(b.length, unitB) &&
    microns(a.width, unitA) === microns(b.width, unitB)
  );
}

function effectiveUnit(offcut: Offcut, project: Project) {
  return offcut.unit === undefined ? project.unit : offcut.unit;
}

function effectiveMaterial(offcut: Offcut, project: Project) {
  return offcut.material === undefined ? project.material : offcut.material;
}

// Rows have no stored identities. Match unchanged rows first so an insertion
// or deletion does not make every subsequent row look edited.
function matchRows<T>(
  before: T[],
  after: T[],
  equal: (a: T, b: T) => boolean,
): RowPair[] {
  const unmatched = new Set(before.keys());
  const pairs = after.map((row, index): RowPair => {
    for (const candidate of unmatched) {
      if (equal(before[candidate], row)) {
        unmatched.delete(candidate);
        return { before: candidate, after: index };
      }
    }
    return { before: null, after: index };
  });
  const remaining = [...unmatched];
  for (const pair of pairs) {
    if (pair.before === null) pair.before = remaining.shift() ?? null;
  }
  return [
    ...pairs,
    ...remaining.map((index) => ({ before: index, after: null })),
  ];
}

function rowChanges(
  a: ComparisonSnapshot,
  b: ComparisonSnapshot,
  offcuts: RowPair[],
) {
  const before = a.project;
  const after = b.project;
  const changes: string[] = [];
  if (before.material !== after.material) {
    changes.push(
      `Project material changed from ${before.material ?? "unknown"} to ${after.material ?? "unknown"}.`,
    );
  }
  if (before.thicknessMm !== after.thicknessMm) {
    changes.push(
      `Required thickness changed from ${measure(before.thicknessMm)} mm to ${measure(after.thicknessMm)} mm.`,
    );
  }
  if (before.unit !== after.unit) {
    changes.push(
      `Project display unit changed from ${before.unit ?? "unknown"} to ${after.unit ?? "unknown"}.`,
    );
  }

  const piecePairs = matchRows(
    before.requiredPieces,
    after.requiredPieces,
    (x, y) =>
      x.quantity === y.quantity &&
      sameDimensions(x, before.unit, y, after.unit),
  );
  for (const pair of piecePairs) {
    const x = pair.before === null ? null : before.requiredPieces[pair.before];
    const y = pair.after === null ? null : after.requiredPieces[pair.after];
    if (!x && y) {
      changes.push(
        `Added ${measure(y.quantity)} required pieces at ${dimensions(y, after.unit)}.`,
      );
    } else if (x && !y) {
      changes.push(
        `Removed ${measure(x.quantity)} required pieces at ${dimensions(x, before.unit)}.`,
      );
    } else if (x && y) {
      const label = `Cut list row ${pair.after! + 1}`;
      if (!sameDimensions(x, before.unit, y, after.unit)) {
        changes.push(
          `${label} dimensions changed from ${dimensions(x, before.unit)} to ${dimensions(y, after.unit)}.`,
        );
      }
      if (x.quantity !== y.quantity) {
        const direction =
          (y.quantity ?? 0) > (x.quantity ?? 0) ? "increased" : "decreased";
        changes.push(
          `${label} quantity ${direction} from ${measure(x.quantity)} to ${measure(y.quantity)}.`,
        );
      }
    }
  }

  for (const pair of offcuts) {
    const x =
      pair.before === null ? null : before.availableOffcuts[pair.before];
    const y = pair.after === null ? null : after.availableOffcuts[pair.after];
    if (!x && y) {
      changes.push(
        `Added ${measure(y.quantity)} offcut(s) at ${dimensions(y, effectiveUnit(y, after))}, ${measure(y.thicknessMm)} mm thick.`,
      );
    } else if (x && !y) {
      changes.push(
        `Removed ${measure(x.quantity)} offcut(s) at ${dimensions(x, effectiveUnit(x, before))}.`,
      );
    } else if (x && y) {
      const label = `Offcut ${pair.after! + 1}`;
      const unitBefore = effectiveUnit(x, before);
      const unitAfter = effectiveUnit(y, after);
      if (!sameDimensions(x, unitBefore, y, unitAfter)) {
        changes.push(
          `${label} dimensions changed from ${dimensions(x, unitBefore)} to ${dimensions(y, unitAfter)}.`,
        );
      }
      if (x.unit !== y.unit) {
        changes.push(
          `${label} display unit changed from ${x.unit ?? (x.unit === null ? "unknown" : "project units")} to ${y.unit ?? (y.unit === null ? "unknown" : "project units")}.`,
        );
      }
      if (x.material !== y.material) {
        changes.push(
          `${label} material changed from ${effectiveMaterial(x, before) ?? "unknown"} to ${effectiveMaterial(y, after) ?? "unknown"}.`,
        );
      }
      if (x.thicknessMm !== y.thicknessMm) {
        changes.push(
          `${label} thickness changed from ${measure(x.thicknessMm)} mm to ${measure(y.thicknessMm)} mm.`,
        );
      }
      if (x.quantity !== y.quantity) {
        changes.push(
          `${label} quantity changed from ${measure(x.quantity)} to ${measure(y.quantity)}.`,
        );
      }
    }
  }
  return changes;
}

function settingChanges(before: Settings, after: Settings) {
  const changes: string[] = [];
  if (!sameDimensions(before, before.unit, after, after.unit)) {
    changes.push(
      `New sheet dimensions changed from ${dimensions(before, before.unit)} to ${dimensions(after, after.unit)}.`,
    );
  }
  if (before.unit !== after.unit) {
    changes.push(
      `New sheet display unit changed from ${before.unit} to ${after.unit}.`,
    );
  }
  if (before.price !== after.price) {
    const price = (rupees: number | null) =>
      rupees === null ? "unpriced" : formatMoney(Math.round(rupees * 100));
    changes.push(
      `Price per new sheet changed from ${price(before.price)} to ${price(after.price)}.`,
    );
  }
  if (before.kerf !== after.kerf) {
    changes.push(
      `Saw kerf changed from ${measure(before.kerf)} mm to ${measure(after.kerf)} mm.`,
    );
  }
  if (before.rotate !== after.rotate) {
    changes.push(
      after.rotate ? "Rotation was enabled." : "Rotation was disabled.",
    );
  }
  return changes;
}

function exclusionReason(
  label: string,
  reason: string,
  offcut: Offcut,
  project: Project,
) {
  if (reason === "Different material") {
    return `${label} is ${effectiveMaterial(offcut, project)}, but this job requires ${project.material}.`;
  }
  if (reason.includes("mm vs required")) {
    return `${label} is ${offcut.thicknessMm} mm thick, but this job requires ${project.thicknessMm} mm.`;
  }
  const missing = [
    [offcut.length, "length"],
    [offcut.width, "width"],
    [offcut.quantity, "quantity"],
    [offcut.thicknessMm, "thickness"],
    [effectiveUnit(offcut, project), "unit"],
    [effectiveMaterial(offcut, project), "material"],
  ]
    .filter(([value]) => value === null)
    .map(([, key]) => key);
  if (missing.length) return `${label} is missing ${missing.join(", ")}.`;
  return reason;
}

function excluded(snapshot: ComparisonSnapshot) {
  const exclusions = new Map<number, Exclusion>();
  for (const skipped of snapshot.plan.skipped) {
    const match = /^Offcut (\d+) · (.+)$/.exec(skipped);
    if (!match) continue;
    const index = Number(match[1]) - 1;
    const offcut = snapshot.project.availableOffcuts[index];
    if (!offcut) continue;
    const label = `Offcut ${index + 1}`;
    exclusions.set(index, {
      label,
      reason: exclusionReason(label, match[2], offcut, snapshot.project),
    });
  }
  return exclusions;
}

function reuseExplanations(
  a: ComparisonSnapshot,
  b: ComparisonSnapshot,
  offcuts: RowPair[],
) {
  const previousUsed = new Set(a.plan.chosen.boards.map((board) => board.row));
  const newlyUsed = new Set(
    offcuts
      .filter(
        ({ before, after }) =>
          after !== null && (before === null || !previousUsed.has(before + 1)),
      )
      .map(({ after }) => after! + 1),
  );
  const pieces = new Map<number, Map<string, number>>();
  const unit = b.project.unit ?? b.settings.unit;
  for (const board of b.plan.chosen.boards) {
    if (!newlyUsed.has(board.row)) continue;
    const groups = pieces.get(board.row) ?? new Map<string, number>();
    for (const cut of board.placements) {
      const label = dimensions(
        { length: cut.w / units[unit], width: cut.h / units[unit] },
        unit,
      );
      groups.set(label, (groups.get(label) ?? 0) + 1);
    }
    pieces.set(board.row, groups);
  }
  return [...pieces].map(([row, groups]) => {
    const cuts = [...groups].map(([size, count]) => `${count} at ${size}`);
    return `Reused offcut ${row} supplies ${cuts.join(" and ")}.`;
  });
}

function fit(piece: Size, board: Size, rotate: boolean) {
  return (
    (piece.w <= board.w && piece.h <= board.h) ||
    (rotate && piece.h <= board.w && piece.w <= board.h)
  );
}

function incompleteExplanation(snapshot: ComparisonSnapshot, label: string) {
  if (snapshot.plan.chosen.complete) return null;
  const job = prepare(snapshot.project, snapshot.settings);
  const boards = [job.sheet, ...job.stock];
  const oversized = snapshot.plan.chosen.unplaced.filter(
    (piece) => !boards.some((board) => fit(piece, board, job.rotate)),
  );
  const oversizedRows = [...new Set(oversized.map((piece) => piece.row))];
  const count = snapshot.plan.chosen.unplaced.length;
  return (
    `${label} layout has ${count} unplaced piece${count === 1 ? "" : "s"}.` +
    (oversizedRows.length
      ? ` Cut list ${oversizedRows.length === 1 ? "row" : "rows"} ${oversizedRows.join(", ")} cannot fit on any available compatible board with the allowed rotation.`
      : "")
  );
}

export function comparePlans(
  a: ComparisonSnapshot,
  b: ComparisonSnapshot,
): PlanComparison {
  const oldPlan = a.plan;
  const newPlan = b.plan;
  const pair = <T>(before: T, after: T) => ({ before, after });
  const spend = (plan: Estimate) =>
    plan.chosen.complete ? plan.chosen.spend : null;
  const savings = (plan: Estimate) =>
    plan.chosen.complete && plan.baseline.complete ? plan.savings : null;
  const placed = (plan: Estimate) =>
    plan.chosen.boards.reduce((n, board) => n + board.placements.length, 0);
  const metrics: Metrics = {
    sheets: pair(oldPlan.chosen.purchased, newPlan.chosen.purchased),
    offcuts: pair(oldPlan.chosen.offcuts, newPlan.chosen.offcuts),
    purchaseCost: pair(spend(oldPlan), spend(newPlan)),
    savings: pair(savings(oldPlan), savings(newPlan)),
    utilization: pair(oldPlan.chosen.utilization, newPlan.chosen.utilization),
    placed: pair(placed(oldPlan), placed(newPlan)),
  };
  const { before, after } = metrics.purchaseCost;
  const purchaseDelta =
    before === null || after === null ? null : after - before;
  const offcuts = matchRows(
    a.project.availableOffcuts,
    b.project.availableOffcuts,
    (x, y) =>
      x.quantity === y.quantity &&
      x.thicknessMm === y.thicknessMm &&
      x.material === y.material &&
      sameDimensions(
        x,
        effectiveUnit(x, a.project),
        y,
        effectiveUnit(y, b.project),
      ),
  );
  const changes = [
    ...rowChanges(a, b, offcuts),
    ...settingChanges(a.settings, b.settings),
  ];
  const previousExcluded = excluded(a);
  const currentExcluded = excluded(b);
  const newlyExcluded: Exclusion[] = [];
  for (const { before, after } of offcuts) {
    if (after === null || (before !== null && previousExcluded.has(before)))
      continue;
    const exclusion = currentExcluded.get(after);
    if (exclusion) newlyExcluded.push(exclusion);
  }
  const explanations = [
    ...[...currentExcluded.values()].map(
      ({ label, reason }) => `${label} is excluded. ${reason}`,
    ),
    ...reuseExplanations(a, b, offcuts),
  ];
  const previousIncomplete = incompleteExplanation(a, "Previous");
  const currentIncomplete = incompleteExplanation(b, "Current");
  if (previousIncomplete) explanations.push(previousIncomplete);
  if (currentIncomplete) explanations.push(currentIncomplete);
  if (newPlan.chosen.complete && !newPlan.baseline.complete) {
    explanations.push(
      "Estimated savings are unavailable because the new-sheet-only layout could not place every piece.",
    );
  } else if (newPlan.chosen.complete && newPlan.chosen.spend === null) {
    explanations.push(
      "Set a price per new sheet to estimate purchase cost and savings.",
    );
  }

  if (purchaseDelta === null) {
    explanations.push(
      "Purchase cost comparison is available when both layouts are complete and priced.",
    );
  } else if (purchaseDelta === 0) {
    explanations.push("The estimated purchase cost did not change.");
  } else {
    const sheetChange = metrics.sheets.after - metrics.sheets.before;
    const sheetCount = Math.abs(sheetChange);
    const sheetText =
      sheetChange === 0
        ? ""
        : ` The current plan buys ${sheetCount} ${sheetChange > 0 ? "more" : "fewer"} new sheet${sheetCount === 1 ? "" : "s"}.`;
    explanations.push(
      `After the confirmed changes, estimated purchase cost ${purchaseDelta > 0 ? "increased" : "decreased"} by ${formatMoney(Math.abs(purchaseDelta))}.${sheetText}`,
    );
  }
  return { metrics, purchaseDelta, changes, newlyExcluded, explanations };
}
