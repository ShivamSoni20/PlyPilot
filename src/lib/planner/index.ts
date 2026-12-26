import type { Project } from "../measurements";
import { prepare, type Job, type Size, type Settings } from "./input";
import { verify, type Board, type Layout } from "./verify";

type Space = Size & { x: number; y: number };
const area = (s: Size) => BigInt(s.w) * BigInt(s.h);
function compare(a: bigint, b: bigint) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function pack(
  job: Job,
  reuse: boolean,
  vertical: boolean,
  longFirst: boolean,
  smallFirst = false,
  rotatedFirst = false,
): Layout {
  const { kerf, rotate, sheet } = job;
  const orientations = rotate ? [rotatedFirst, !rotatedFirst] : [false];
  const queue = job.pieces.slice().sort((a, b) => {
    const longest = Math.max(b.w, b.h) - Math.max(a.w, a.h);
    const largest = compare(area(b), area(a));
    if (smallFirst) return -largest || a.row - b.row;
    return (
      (longFirst ? longest : largest) ||
      (longFirst ? largest : longest) ||
      a.row - b.row
    );
  });
  const boards: Board[] = [],
    unplaced: Job["pieces"] = [];
  const stock = [...(reuse ? job.stock : [])].sort((a, b) =>
    compare(area(a), area(b)),
  );
  const sources = [
    ...stock,
    ...queue.map((_, i) => ({ ...sheet, id: "S" + (i + 1), row: 0 })),
  ];
  const free = new Map<string, Space[]>();
  let opened = 0;
  for (const part of queue) {
    let best:
      | {
          board: (typeof sources)[number];
          space: Space;
          w: number;
          h: number;
          rotated: boolean;
          score: bigint;
        }
      | undefined;
    for (const board of sources) {
      if (!board.row && !free.has(board.id) && board.id !== "S" + (opened + 1))
        continue;
      const spaces = free.get(board.id) ?? [
        { x: 0, y: 0, w: board.w, h: board.h },
      ];
      for (const space of spaces) {
        for (const rotated of orientations) {
          if (rotated && part.w === part.h) continue;
          const w = rotated ? part.h : part.w,
            h = rotated ? part.w : part.h;
          if (w > space.w || h > space.h) continue;
          const score = area(space) - area(part);
          if (!best || score < best.score)
            best = { board, space, w, h, rotated, score };
        }
      }
      // Reuse stock first, then fill open sheets before buying another one.
      if (best && (!board.row || !reuse)) break;
    }
    if (!best) {
      unplaced.push(part);
      continue;
    }
    const { board, space, w, h, rotated } = best;
    const { x, y } = space;
    let list = free.get(board.id);
    if (!list) {
      list = [space];
      free.set(board.id, list);
      if (!board.row) opened++;
      boards.push({ ...board, placements: [] });
    }
    list.splice(list.indexOf(space), 1);
    const right = space.w - w - kerf,
      bottom = space.h - h - kerf;
    if (right > 0)
      list.push({ x: x + w + kerf, y, w: right, h: vertical ? space.h : h });
    if (bottom > 0)
      list.push({ x, y: y + h + kerf, w: vertical ? w : space.w, h: bottom });
    boards
      .find((b) => b.id === board.id)!
      .placements.push({ ...part, x, y, w, h, rotated });
  }
  return { boards, unplaced };
}

function candidate(
  job: Job,
  reuse: boolean,
  vertical: boolean,
  longFirst: boolean,
  smallFirst = false,
  rotatedFirst = false,
) {
  const layout = pack(job, reuse, vertical, longFirst, smallFirst, rotatedFirst);
  return { ...layout, ...verify(job, layout) };
}
export type Result = ReturnType<typeof candidate>;
function rank(a: Result, b: Result) {
  const reusedCount = (r: Result) =>
    r.boards.reduce((n, b) => n + (b.row ? b.placements.length : 0), 0);
  return (
    a.unplaced.length - b.unplaced.length ||
    a.purchased - b.purchased ||
    a.offcuts - b.offcuts ||
    reusedCount(b) - reusedCount(a) ||
    a.boards
      .map((b) => b.id)
      .join(",")
      .localeCompare(b.boards.map((b) => b.id).join(","), "en")
  );
}
function bestLayout(job: Job, reuse: boolean) {
  const runs: Result[] = [];
  for (const rotatedFirst of job.rotate ? [false, true] : [false]) {
    for (const vertical of [false, true]) {
      for (const longFirst of [false, true])
        runs.push(candidate(job, reuse, vertical, longFirst, false, rotatedFirst));
      if (reuse) runs.push(candidate(job, true, vertical, false, true, rotatedFirst));
    }
  }
  return runs.sort(rank)[0];
}
export function optimize(input: Project, settings: Settings) {
  const job = prepare(input, settings);
  const baseline = bestLayout(job, false);
  const reused = job.stock.length ? bestLayout(job, true) : undefined;
  const chosen = reused && rank(reused, baseline) < 0 ? reused : baseline;
  const used = new Set(chosen.boards.map((b) => b.id));
  const skipped = [
    ...job.excluded,
    ...job.stock
      .filter((s) => !used.has(s.id))
      .map((s) => s.id + " · Compatible, unused in this layout"),
  ];
  const savings =
    baseline.spend !== null && chosen.spend !== null
      ? baseline.spend - chosen.spend
      : null;
  return { chosen, baseline, skipped, savings };
}
export type Estimate = ReturnType<typeof optimize>;
