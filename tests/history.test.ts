import { describe, expect, it } from "vitest";
import {
  confirmVersion,
  createHistory,
  currentVersion,
  HISTORY_LIMIT,
  isCurrentVersion,
  previousVersion,
  redoVersion,
  restoreVersion,
  undoVersion,
} from "../src/lib/history";
import { applyEdit, type Project } from "../src/lib/measurements";
import { optimize } from "../src/lib/planner";
import { changeUnit, defaults, example } from "../src/lib/planner/input";

const offcut = { length: 48, width: 24, quantity: 1, thicknessMm: 18 };
const reuse: Project = { ...example, availableOffcuts: [offcut] };
const baseline = () =>
  confirmVersion(createHistory(), example, defaults, "initial", 0);
const added = () => confirmVersion(baseline(), reuse, defaults, "manual", 1000);
const voiceText = "Arre purana wala 18 mm nahi, 12 mm ka hai.";
const voiceCorrection = () =>
  applyEdit(
    { text: voiceText, previous: reuse },
    {
      availableOffcuts: [{ index: 0, thicknessMm: 12 }],
    },
  );

describe("confirmed plan history", () => {
  it("records initial creation with a stable ID and deterministic timestamp", () => {
    const history = baseline();
    const [entry] = history.entries;
    expect(entry).toMatchObject({
      id: 1,
      source: "initial",
      timestamp: 0,
      description: "Created project",
      before: null,
      impact: { spend: null, savings: null, sheets: null },
    });
    expect(currentVersion(history)?.plan.chosen.spend).toBe(480000);
    expect(history).toEqual(baseline());
    expect(previousVersion(history)).toBeNull();
  });

  it("protects project, options, and solved plan snapshots from mutation", () => {
    const project = structuredClone(reuse);
    const settings = { ...defaults };
    const history = confirmVersion(
      baseline(),
      project,
      settings,
      "manual",
      1000,
    );
    project.availableOffcuts[0].thicknessMm = 12;
    settings.price = 3000;
    const saved = currentVersion(history)!;
    expect(saved.project.availableOffcuts[0].thicknessMm).toBe(18);
    expect(saved.settings.price).toBe(2400);
    expect(saved.plan.chosen.spend).toBe(240000);
    expect(Object.isFrozen(saved.project.availableOffcuts[0])).toBe(true);
    expect(Object.isFrozen(saved.plan.chosen.boards[0].placements)).toBe(true);
    expect(Object.isFrozen(history.entries[1])).toBe(true);
    expect(Object.isFrozen(history.entries)).toBe(true);
  });

  it("re-solves undo and redo and preserves a verified baseline for comparison", () => {
    const history = added();
    const undone = undoVersion(history);
    expect(currentVersion(undone)?.plan).toEqual(optimize(example, defaults));
    expect(currentVersion(undone)?.plan).not.toBe(
      previousVersion(history)?.plan,
    );
    const redone = redoVersion(undone);
    expect(currentVersion(redone)?.plan).toEqual(optimize(reuse, defaults));
    expect(currentVersion(redone)?.plan).not.toBe(
      currentVersion(history)?.plan,
    );
    expect(previousVersion(redone)?.plan.chosen.spend).toBe(480000);
    expect(currentVersion(undoVersion(undone))).toBeNull();
  });

  it("drops redo after a valid new edit, with no reused IDs", () => {
    const undone = undoVersion(added());
    const same = confirmVersion(
      undone,
      structuredClone(example),
      { ...defaults },
      "manual",
      2000,
    );
    expect(same).toBe(undone);
    expect(redoVersion(same).cursor).toBe(2);
    const branch = confirmVersion(
      undone,
      example,
      { ...defaults, kerf: 4 },
      "settings",
      3000,
    );
    expect(branch.entries.map((entry) => entry.id)).toEqual([1, 3]);
    expect(branch.entries[1].after.settings.kerf).toBe(4);
    expect(redoVersion(branch)).toBe(branch);
  });

  it("retains 30 applied edits and a valid anchor at the eviction boundary", () => {
    let history = baseline();
    for (let i = 1; i <= HISTORY_LIMIT + 2; i++) {
      history = confirmVersion(
        history,
        example,
        { ...defaults, price: 2400 + i },
        "settings",
        i,
      );
    }
    expect(history.entries).toHaveLength(HISTORY_LIMIT);
    expect(history.entries[0].id).toBe(4);
    expect(currentVersion(history)?.id).toBe(33);
    for (let i = 0; i < HISTORY_LIMIT; i++) history = undoVersion(history);
    expect(currentVersion(history)?.id).toBe(3);
    expect(undoVersion(history)).toBe(history);
    expect(redoVersion(history).cursor).toBe(1);
  });

  it("resets to a blank history with neither undo nor redo", () => {
    const history = createHistory();
    expect(history.entries).toHaveLength(0);
    expect(currentVersion(history)).toBeNull();
    expect(previousVersion(history)).toBeNull();
    expect(undoVersion(history)).toBe(history);
    expect(redoVersion(history)).toBe(history);
    expect(isCurrentVersion(history, example, defaults)).toBe(false);
  });

  it("treats manual typing as a draft and groups all input edits at confirmation", () => {
    const history = added();
    const draft = structuredClone(reuse);
    draft.requiredPieces[0].length = 44;
    expect(isCurrentVersion(history, draft, defaults)).toBe(false);
    draft.requiredPieces[0].quantity = 3;
    draft.thicknessMm = 17;
    expect(history.entries).toHaveLength(2);
    expect(currentVersion(history)?.project.requiredPieces[0]).toMatchObject({
      length: 45,
      quantity: 4,
    });
    const confirmed = confirmVersion(history, draft, defaults, "manual", 2000);
    expect(confirmed.entries).toHaveLength(3);
    expect(isCurrentVersion(confirmed, draft, defaults)).toBe(true);
    expect(currentVersion(confirmed)?.project.thicknessMm).toBe(17);
  });

  it("records matching stock savings and a voice correction through the real merge path", () => {
    const withStock = added();
    expect(withStock.entries[1].impact).toEqual({
      spend: -240000,
      savings: 240000,
      sheets: -1,
    });
    const corrected = confirmVersion(
      withStock,
      voiceCorrection(),
      defaults,
      "voice",
      2000,
    );
    const correction = corrected.entries[2];
    expect(correction).toMatchObject({
      source: "voice",
      impact: { spend: 240000, savings: -240000, sheets: 1 },
    });
    expect(correction.description).toMatch(/12 mm/);
    expect(correction.after.project.requiredPieces).toEqual(
      reuse.requiredPieces,
    );
    expect(correction.after.project.availableOffcuts[0].thicknessMm).toBe(12);
    expect(correction.after.plan.chosen.purchased).toBe(2);
    expect(currentVersion(undoVersion(corrected))?.plan.chosen.spend).toBe(
      240000,
    );
  });

  it("leaves history untouched after failed extraction or invalid confirmation", () => {
    const history = added();
    expect(() =>
      applyEdit(
        { text: voiceText, previous: reuse },
        {
          availableOffcuts: [{ index: 0, thicknessMm: -12 }],
        },
      ),
    ).toThrow();
    const draft = structuredClone(reuse);
    draft.requiredPieces[0].width = 0;
    expect(() =>
      confirmVersion(history, draft, defaults, "manual", 2000),
    ).toThrow();
    expect(history.entries).toHaveLength(2);
    expect(currentVersion(history)?.id).toBe(2);
  });

  it("restores a previous version with exact settings and converted units", () => {
    const history = added();
    const converted = changeUnit(reuse, "mm");
    const changed = confirmVersion(
      history,
      converted,
      { ...defaults, rotate: true },
      "settings",
      2000,
    );
    const restored = restoreVersion(changed, 2, 3000);
    expect(restored.entries[3]).toMatchObject({
      id: 4,
      source: "restore",
      timestamp: 3000,
      before: { id: 3 },
    });
    expect(restored.entries[3].description).toMatch(/Restored version 2/);
    expect(currentVersion(restored)?.project).toEqual(reuse);
    expect(currentVersion(restored)?.settings).toEqual(defaults);
    expect(currentVersion(restored)?.plan).toEqual(optimize(reuse, defaults));
    expect(currentVersion(restored)?.plan).not.toBe(
      currentVersion(history)?.plan,
    );
    expect(currentVersion(undoVersion(restored))?.project.unit).toBe("mm");
    expect(restoreVersion(restored, 999, 3000)).toBe(restored);
  });

  it("suppresses benefits when one version has no price or cannot place every piece", () => {
    const noPrice = confirmVersion(
      added(),
      reuse,
      { ...defaults, price: null },
      "settings",
      2000,
    );
    expect(noPrice.entries[2].impact).toEqual({
      spend: null,
      savings: null,
      sheets: 0,
    });
    const impossible = structuredClone(reuse);
    impossible.requiredPieces[0].length = 500;
    const incomplete = confirmVersion(
      added(),
      impossible,
      defaults,
      "manual",
      2000,
    );
    expect(currentVersion(incomplete)?.plan.chosen.complete).toBe(false);
    expect(incomplete.entries[2].impact).toEqual({
      spend: null,
      savings: null,
      sheets: null,
    });
  });
});
