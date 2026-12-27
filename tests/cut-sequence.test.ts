import { expect, it } from "vitest";
import { optimize } from "../src/lib/planner";
import { defaults, example } from "../src/lib/planner/input";
import { replay, type Board } from "../src/lib/planner/verify";

function stock(length: number, width: number, quantity = 1) {
  return optimize(
    { ...example, unit: "mm", requiredPieces: [{ length, width, quantity }] },
    { ...defaults, unit: "mm", length: 100, width: 70, kerf: 3 },
  ).chosen.boards[0];
}
it("replays recorded split order and spans including kerf", () => {
  const board = stock(45, 20);
  const lines = replay(board, 3000);
  expect(lines.map((l) => l.axis)).toEqual(
    board.placements[0].cuts.map((c) => c.axis),
  );
  const first = lines[0];
  expect(first).toMatchObject({
    boardId: board.id,
    pieceId: board.placements[0].id,
    kerf: 3000,
  });
  expect(first.axis === "x" ? first.y2 - first.y1 : first.x2 - first.x1).toBe(
    first.axis === "x" ? 70000 : 100000,
  );
  expect(lines[1].axis === "x" ? lines[1].y2 : lines[1].x2).toBe(first.at);
});
it("uses real split offsets and never creates strokes for full sheets", () => {
  expect(replay(stock(100, 70), 3000)).toEqual([]);
  const board = stock(45, 70, 2);
  expect(replay(board, 3000).map((c) => [c.x1, c.x2, c.y1, c.y2])).toEqual([
    [45000, 45000, 0, 70000],
    [93000, 93000, 0, 70000],
  ]);
});
it("rejects corrupted blade offsets, axis, missing strokes and negative kerf", () => {
  const board = stock(45, 20);
  const sample = board.placements[0];
  for (const cuts of [
    [],
    [...sample.cuts, sample.cuts[0]],
    [{ axis: "z", at: 1 }],
    [{ axis: "x", at: NaN }],
    sample.cuts.map((c) => ({ ...c, at: c.at + 1 })),
  ]) {
    const corrupt = { ...board, placements: [{ ...sample, cuts }] } as Board;
    expect(() => replay(corrupt, 3000)).toThrow();
  }
  expect(() => replay(board, -1)).toThrow();
  expect(() => replay(stock(97, 70), 4000)).toThrow();
});
