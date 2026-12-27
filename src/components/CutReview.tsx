import type { Stroke } from "@/lib/planner/verify";
import { units, type Unit } from "@/lib/units";

export function CutReview({
  strokes,
  index,
  onSelect,
  unit,
}: {
  strokes: Stroke[];
  index: number;
  onSelect: (n: number) => void;
  unit: Unit;
}) {
  const line = strokes[index];
  const size = (v: number) => Number((v / units[unit]).toFixed(6));
  if (!strokes.length)
    return <p>Exact fit. No recorded cuts for the placed parts.</p>;
  return (
    <section className="cut-review" aria-label="Cutting sequence">
      <button aria-pressed={!!line} onClick={() => onSelect(line ? -1 : 0)}>
        {line ? "Hide cutting sequence" : "Show cutting sequence"}
      </button>
      {line && (
        <>
          <p className="caution">
            Planning visualization only. Verify the sequence, stock, grain and
            blade at the workshop before cutting.
          </p>
          <div className="sequence-actions">
            <button
              aria-label="Previous cut"
              disabled={!index}
              onClick={() => onSelect(index - 1)}
            >
              ← Back
            </button>
            <label>
              Cut{" "}
              <select
                aria-label="Cut number"
                value={index}
                onChange={(e) => onSelect(Number(e.target.value))}
              >
                {strokes.map((s, n) => (
                  <option key={n} value={n}>
                    {n + 1} · {s.boardId}
                  </option>
                ))}
              </select>{" "}
              of {strokes.length}
            </label>
            <button
              aria-label="Next cut"
              disabled={index === strokes.length - 1}
              onClick={() => onSelect(index + 1)}
            >
              Next →
            </button>
          </div>
          <p role="status">
            Board {line.boardId} · {line.pieceId} ·{" "}
            {line.axis === "x" ? "Vertical" : "Horizontal"} cut at{" "}
            {size(line.axis === "x" ? line.x1 : line.y1)} {unit} from the{" "}
            {line.axis === "x" ? "left" : "top"} edge · Blade allowance{" "}
            {line.kerf / 1000} mm
          </p>
          <p>
            Stroke ({size(line.x1)}, {size(line.y1)}) → ({size(line.x2)},{" "}
            {size(line.y2)}) {unit} from the top left. Dashed lines show earlier
            cuts.
          </p>
        </>
      )}
    </section>
  );
}
