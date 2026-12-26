import type { Item, Job } from "./input";

export type Placement = Item & { x: number; y: number; rotated: boolean };
export type Board = Item & { placements: Placement[] };
export type Layout = { boards: Board[]; unplaced: Item[] };

function check(ok: boolean) {
  if (!ok)
    throw Error(
      "Layout validation failed. Review the measurements and try again.",
    );
}

// This pass knows nothing about the packer's free rectangles or scoring.
export function verify(job: Job, layout: Layout) {
  const pending = new Map(job.pieces.map((p) => [p.id, p]));
  const inventory = new Map(job.stock.map((s) => [s.id, s]));
  let purchased = 0,
    used = 0n,
    area = 0n;
  for (const board of layout.boards) {
    const source = inventory.get(board.id);
    if (source) {
      check(
        board.row === source.row &&
          board.w === source.w &&
          board.h === source.h,
      );
      inventory.delete(board.id);
    } else {
      check(
        board.id === "S" + ++purchased &&
          board.row === 0 &&
          board.w === job.sheet.w &&
          board.h === job.sheet.h,
      );
    }
    check(board.placements.length > 0);
    area += BigInt(board.w) * BigInt(board.h);
    for (const [i, p] of board.placements.entries()) {
      const original = pending.get(p.id);
      if (!original) throw Error("Unknown or repeated piece");
      pending.delete(p.id);
      check(p.row === original.row && (!p.rotated || job.rotate));
      check(
        p.w === (p.rotated ? original.h : original.w) &&
          p.h === (p.rotated ? original.w : original.h),
      );
      check(
        Number.isSafeInteger(p.x) &&
          Number.isSafeInteger(p.y) &&
          p.x >= 0 &&
          p.y >= 0 &&
          p.x + p.w <= board.w &&
          p.y + p.h <= board.h,
      );
      used += BigInt(p.w) * BigInt(p.h);
      for (let j = 0; j < i; j++) {
        const q = board.placements[j],
          k = job.kerf;
        check(
          p.x >= q.x + q.w + k ||
            q.x >= p.x + p.w + k ||
            p.y >= q.y + q.h + k ||
            q.y >= p.y + p.h + k,
        );
      }
    }
  }
  for (const p of layout.unplaced) {
    const original = pending.get(p.id);
    check(original?.row === p.row && original.w === p.w && original.h === p.h);
    pending.delete(p.id);
  }
  check(pending.size === 0);
  const complete = layout.unplaced.length === 0;
  return {
    complete,
    purchased,
    offcuts: layout.boards.length - purchased,
    spend: complete && job.price !== null ? purchased * job.price : null,
    usedArea: used,
    remainingArea: area - used,
    utilization: area ? Number(used) / Number(area) : 0,
  };
}
