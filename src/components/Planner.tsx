import { replay } from "@/lib/planner/verify";
import { CutReview } from "./CutReview";
import { useId, useState, useMemo } from "react";
import { CheckCircle2, Minus, Plus, Ruler } from "lucide-react";
import { type Estimate } from "@/lib/planner";
import {
  units,
  convertSize,
  type Settings,
  type Unit,
} from "@/lib/planner/input";
import type { Project } from "@/lib/measurements";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const money = (value: number) => rupees.format(value / 100);
const area = (value: bigint) =>
  (Number(value) / 1e12).toLocaleString("en-IN", { maximumFractionDigits: 6 }) +
  " m²";

type Props = {
  settings: Settings;
  disabled: boolean;
  onChange: (s: Settings) => void;
  confirm: () => void;
};
export function Planner({
  settings: s,
  onChange,
  confirm,
  disabled,
}: Props) {
  function field(key: "length" | "width" | "kerf" | "price", label: string) {
    return (
      <label>
        {label}
        <input
          type="number"
          min={0}
          step="any"
          value={s[key] ?? ""}
          placeholder={key === "price" ? "Optional" : "Required"}
          onChange={(e) =>
            onChange({
              ...s,
              [key]: e.target.value === "" ? null : e.target.valueAsNumber,
            })
          }
        />
      </label>
    );
  }
  return (
    <section id="sheet-options" className="card list planner">
      <h2>
        <Ruler />
        New sheet &amp; blade
      </h2>
      <fieldset disabled={disabled}>
        {field("length", "Sheet length")}
        {field("width", "Sheet width")}
        <label>
          Sheet unit
          <select
            value={s.unit}
            onChange={(e) => {
              const unit = e.target.value as Unit;
              onChange({
                ...s,
                unit,
                length: convertSize(s.length, s.unit, unit),
                width: convertSize(s.width, s.unit, unit),
              });
            }}
          >
            {Object.keys(units).map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        {field("price", "Price per sheet (₹)")}
        {field("kerf", "Blade kerf (mm)")}
        <label className="rotate-option">
          <input
            type="checkbox"
            checked={s.rotate}
            onChange={(e) => onChange({ ...s, rotate: e.target.checked })}
          />
          Allow 90° rotation
        </label>
      </fieldset>
      <p>
        Rotation changes the grain direction. Kerf is the width removed by each
        cut. Edge trim is zero.
      </p>
      <button
        className="primary optimize-button"
        disabled={disabled}
        onClick={confirm}
      >
        Optimize layout
      </button>
    </section>
  );
}

export function Layout({
  row,
  onRow,
  sharedWidth,
  sharedZoom,
  plan,
  settings: s,
  data,
}: Pick<Props, "settings"> & {
    data: Project;
  plan: Estimate;
  row?: number;
  onRow?: (row: number) => void;
  sharedWidth?: number;
  sharedZoom?: [number, (value: number) => void];
}) {
  const { chosen: c, baseline, skipped, savings } = plan;
  const scale = sharedWidth ?? Math.max(1, ...c.boards.map((b) => b.w));
  const boards = c.boards
    .slice()
    .sort((a, b) => Number(Boolean(a.row)) - Number(Boolean(b.row)));
  const size = (n: number) => Number((n / units[s.unit]).toFixed(6));
  const [localRow, setLocalRow] = useState(0);
  const focus = row ?? localRow;
  const setFocus = onRow ?? setLocalRow;
  const [selected, select] = useState("");
  const [step, setStep] = useState(-1);
  const strokes = useMemo(
    () => c.boards.flatMap((b) => replay(b, Math.round(s.kerf! * 1000))),
    [c, s.kerf],
  );
  const current = strokes[step];
  const visible = current
    ? boards.filter((b) => b.id === current.boardId)
    : boards;
  function pick(id: string, index: number) {
    setFocus(index);
    select(id);
  }
  const board = boards.find((b) => b.placements.some((p) => p.id === selected));
  const piece = board?.placements.find((p) => p.id === selected);
  const localZoom = useState(100);
  const [zoom, setZoom] = sharedZoom ?? localZoom;
  const pattern = useId();
  const placed = c.boards.reduce(
    (total, board) => total + board.placements.length,
    0,
  );
  return (
    <section className="card list estimate" aria-live="polite">
      <div className="canvas-toolbar">
        <h2>{c.complete ? "Cutting layout" : "Partial layout"}</h2>
        <span className="placed-count">
          {c.complete && <CheckCircle2 size={17} />}
          {placed} of {placed + c.unplaced.length} placed
        </span>
        <div className="zoom-controls" role="group" aria-label="Layout zoom">
          <button
            aria-label="Zoom out"
            disabled={zoom === 50}
            onClick={() => setZoom(zoom - 25)}
          >
            <Minus size={16} />
          </button>
          <button aria-label="Fit to view" onClick={() => setZoom(100)}>
            Fit
          </button>
          <button aria-label="Reset zoom" onClick={() => setZoom(100)}>
            {zoom}%
          </button>
          <button
            aria-label="Zoom in"
            disabled={zoom === 200}
            onClick={() => setZoom(zoom + 25)}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <p className="plan-assumptions">
        {data.material} · {data.thicknessMm} mm · {s.length} × {s.width}{" "}
        {s.unit} · {s.kerf} mm kerf · Rotation {s.rotate ? "on" : "off"} ·{" "}
        {s.price === null
          ? "Unpriced"
          : money(Math.round(s.price * 100)) + " per sheet"}
      </p>
      {!c.complete ? (
        <div className="warn" role="alert">
          No complete plan found with the available stock.
          <ul>
            {c.unplaced.map((p) => (
              <li key={p.id}>
                {p.id} · {p.reason}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <div className="metrics">
            <div>
              Sheets to buy<strong>{c.purchased}</strong>
            </div>
            {c.spend !== null && (
              <div>
                New spend<strong>{money(c.spend)}</strong>
              </div>
            )}
            {savings !== null && (
              <div>
                Estimated spend avoided<strong>{money(savings)}</strong>
              </div>
            )}
            <div>
              Offcuts used<strong>{c.offcuts}</strong>
            </div>
            <div>
              Utilization<strong>{(100 * c.utilization).toFixed(2)}%</strong>
            </div>
          </div>
          {savings === null && (
            <p>
              Estimated savings unavailable without a price and a complete
              new-sheet plan.
            </p>
          )}
          <p className="plan-baseline">
            New sheets only ·{" "}
            {baseline.complete
              ? baseline.purchased +
                " sheets" +
                (baseline.spend !== null ? " · " + money(baseline.spend) : "")
              : "Comparison unavailable. Some pieces require existing stock."}
          </p>
        </>
      )}
      <p className="plan-areas">
        Placed area {area(c.usedArea)} · Remaining {area(c.remainingArea)}{" "}
        including kerf and reusable material.
      </p>
      {skipped.length > 0 && (
        <aside>
          <b>Stock left out</b>
          {skipped.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </aside>
      )}
      {c.boards.length > 0 && (
        <>
          <div className="flex gap-2 flex-wrap filters">
            <button
              aria-pressed={!focus}
              onClick={() => {
                setFocus(0);
                select("");
              }}
            >
              All pieces
            </button>
            {data.requiredPieces.map((_, i) => (
              <button
                key={i}
                aria-pressed={focus === i + 1}
                onClick={() => {
                  setFocus(i + 1);
                  select("");
                }}
              >
                Row {i + 1}
              </button>
            ))}
          </div>
          <p>
            All boards use the same scale. Select a piece to highlight its row.
          </p>
          {piece && board && focus === piece.row && (
            <p className="piece-readout" role="status">
              <b>
                {piece.id} · Cut row {piece.row}
              </b>{" "}
              · {size(piece.w)} × {size(piece.h)} {s.unit} · Row quantity{" "}
              {data.requiredPieces[piece.row - 1].quantity} · {board.id}{" "}
              {board.row ? "offcut " + board.row : "new sheet"} ·{" "}
              {piece.rotated ? "Rotated 90°" : "No rotation"}
            </p>
          )}
          <CutReview
            strokes={strokes}
            unit={s.unit}
            index={step}
            onSelect={setStep}
          />
          <div
            className="board-scroll"
            role="region"
            tabIndex={0}
            aria-label="Sheet diagrams"
          >
            <div
              className="boards"
              style={{
                width: sharedWidth
                  ? zoom + "%"
                  : `min(${zoom}%, ${zoom * 8.8}px)`,
              }}
            >
              {visible.map((b) => (
                <figure key={b.id}>
                  <h3>
                    {b.id} ·{" "}
                    {b.row ? "Reused offcut from row " + b.row : "New sheet"}
                  </h3>
                  <div
                    className="board-frame"
                    style={{ width: (100 * b.w) / scale + "%" }}
                  >
                    <div className="board-ruler">
                      {size(b.w)} × {size(b.h)} {s.unit}
                    </div>
                    <svg
                      viewBox={`0 0 ${b.w} ${b.h}`}
                      aria-label={b.id + " cutting layout"}
                      role="group"
                    >
                      <defs>
                        <pattern
                          id={pattern + b.id}
                          width={scale / 92}
                          height={scale / 92}
                          patternUnits="userSpaceOnUse"
                        >
                          <path
                            d={`M 0 ${scale / 92} L ${scale / 92} 0`}
                            stroke="#a19583"
                            strokeWidth={scale / 600}
                          />
                        </pattern>
                        <pattern
                          id={pattern + "grain-" + b.id}
                          width={scale / 3}
                          height={scale / 35}
                          patternUnits="userSpaceOnUse"
                          viewBox="0 0 150 24"
                          preserveAspectRatio="none"
                        >
                          <path
                            d="M0 4C23 10 38 0 64 4S113 9 150 4M0 11C35 6 55 15 86 11S119 7 150 11M0 18C39 22 51 13 80 18S119 21 150 18"
                            fill="none"
                            stroke="#895d32"
                            opacity=".16"
                            strokeWidth=".65"
                          />
                        </pattern>
                      </defs>
                      <rect width={b.w} height={b.h} fill="#f5f0e6" />
                      <rect
                        width={b.w}
                        height={b.h}
                        fill={`url(#${pattern + b.id})`}
                      />
                      {b.placements.map((p) => {
                        const label =
                          p.id + "  " + size(p.w) + " × " + size(p.h);
                        const font = Math.min(
                          p.w / (label.length * 0.7 + 2),
                          p.h / 5,
                          scale / 49,
                        );
                        return (
                          <g
                            key={p.id}
                            role="button"
                            tabIndex={0}
                            aria-label={
                              p.id + " on " + b.id + ", cut row " + p.row
                            }
                            aria-pressed={focus === p.row}
                            onClick={() => pick(p.id, p.row)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                pick(p.id, p.row);
                              }
                            }}
                          >
                            <title>{`${p.id} · ${size(p.w)} × ${size(p.h)} ${s.unit}`}</title>
                            <rect
                              x={p.x}
                              y={p.y}
                              width={p.w}
                              height={p.h}
                              fill={
                                focus === p.row
                                  ? "#f9be83"
                                  : b.row
                                    ? "#d8e7bf"
                                    : "#ebc895"
                              }
                              stroke={focus === p.row ? "#bd4e08" : "#655444"}
                              strokeWidth={
                                scale / (focus === p.row ? 210 : 820)
                              }
                            />
                            <rect
                              x={p.x}
                              y={p.y}
                              width={p.w}
                              height={p.h}
                              fill={`url(#${pattern}grain-${b.id})`}
                            />
                            <rect
                              x={
                                p.x +
                                (p.w - font * (label.length * 0.57 + 1.3)) / 2
                              }
                              y={p.y + p.h / 2 - font}
                              width={font * (label.length * 0.57 + 1.3)}
                              height={font * 2}
                              rx={font * 0.44}
                              fill={focus === p.row ? "#fff2de" : "#fffdf5"}
                            />
                            <text
                              transform={`translate(${p.x + p.w / 2} ${p.y + p.h / 2}) scale(${font / 16})`}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill="#183126"
                              fontSize={16}
                            >
                              {label}
                            </text>
                          </g>
                        );
                      })}
                      {current &&
                        strokes.slice(0, step + 1).map(
                          (line, i) =>
                            line.boardId === b.id && (
                              <g key={i} pointerEvents="none">
                                <line
                                  x1={line.x1}
                                  x2={line.x2}
                                  y1={line.y1}
                                  y2={line.y2}
                                  stroke={i === step ? "#aa2717" : "#003e35"}
                                  strokeWidth={i === step ? 5 : 2}
                                  strokeDasharray={
                                    i === step ? undefined : "6 4"
                                  }
                                  vectorEffect="non-scaling-stroke"
                                />
                                {i === step && (
                                  <circle
                                    cx={(line.x1 + line.x2) / 2}
                                    cy={(line.y1 + line.y2) / 2}
                                    r={Math.min(b.w, b.h) / 27}
                                    fill="#aa2717"
                                  />
                                )}
                                {i === step && (
                                  <text
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    fill="white"
                                    transform={`translate(${(line.x1 + line.x2) / 2} ${(line.y1 + line.y2) / 2}) scale(${Math.min(b.w, b.h) / 620})`}
                                    fontSize={16}
                                  >
                                    {i + 1}
                                  </text>
                                )}
                              </g>
                            ),
                        )}
                    </svg>
                  </div>
                  <figcaption>
                    {b.placements.map((p) => (
                      <button
                        key={p.id}
                        aria-pressed={focus === p.row && selected === p.id}
                        onClick={() => pick(p.id, p.row)}
                      >
                        {p.id} · {size(p.w)} × {size(p.h)} {s.unit}
                        {p.rotated ? " ↻" : ""}
                      </button>
                    ))}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
          <div className="layout-legend">
            <span>
              <i className="legend-new" />
              New sheet
            </span>
            <span>
              <i className="legend-reuse" />
              Reused stock
            </span>
            <span>
              <i className="legend-rest" />
              Remaining area
            </span>
          </div>
        </>
      )}
      <p className="plan-assumptions">
        Heuristic estimate. Verify stock, trim, kerf, grain and sizes before
        cutting. Existing stock costs ₹0 extra. Labour, taxes, delivery and
        resale are excluded.
      </p>
    </section>
  );
}
