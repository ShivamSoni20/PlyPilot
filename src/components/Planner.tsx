import { useState } from "react";
import { Calculator, Printer, Ruler } from "lucide-react";
import { optimize, type Estimate } from "@/lib/planner";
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
  data: Project;
  settings: Settings;
  disabled: boolean;
  onChange: (s: Settings) => void;
  plan: Estimate | null;
  setPlan: (result: Estimate | null) => void;
};
export function Planner({
  data,
  settings: s,
  onChange,
  plan,
  setPlan,
  disabled,
}: Props) {
  const [issue, setIssue] = useState<{
    project: Project;
    settings: Settings;
    message: string;
  }>();
  const error =
    issue?.project === data && issue.settings === s ? issue.message : "";
  function run() {
    setIssue(undefined);
    try {
      setPlan(optimize(data, s));
    } catch (e) {
      setPlan(null);
      setIssue({
        project: data,
        settings: s,
        message: e instanceof Error ? e.message : "Check the measurements.",
      });
    }
  }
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
    <>
      <section className="card list planner">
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
          Rotation changes the grain direction. Kerf is the width removed by
          each cut. Edge trim is zero.
        </p>
        <button className="primary" disabled={disabled} onClick={run}>
          <Calculator size={18} />
          Confirm &amp; plan cuts
        </button>
        {error && (
          <p className="warn" role="alert">
            {error}
          </p>
        )}
      </section>
      {plan && <Layout plan={plan} settings={s} data={data} />}
    </>
  );
}

function Layout({
  plan,
  settings: s,
  data,
}: Pick<Props, "settings" | "data"> & { plan: Estimate }) {
  const { chosen: c, baseline, skipped, savings } = plan;
  const scale = Math.max(1, ...c.boards.map((b) => b.w));
  const size = (n: number) => Number((n / units[s.unit]).toFixed(6));
  const [focus, setFocus] = useState(0);
  return (
    <section className="card list estimate" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>{c.complete ? "Purchase estimate" : "Partial layout"}</h2>
        {c.complete && (
          <button onClick={() => window.print()}>
            <Printer size={16} />
            Print estimate
          </button>
        )}
      </div>
      <p>
        {data.material} · {data.thicknessMm} mm · {s.length} × {s.width}{" "}
        {s.unit} · {s.kerf} mm kerf · Rotation {s.rotate ? "on" : "off"} ·{" "}
        {s.price === null
          ? "Unpriced"
          : money(Math.round(s.price * 100)) + " per sheet"}
      </p>
      {!c.complete ? (
        <div className="warn" role="alert">
          No complete plan found. Unplaced pieces exceed the available sizes in
          allowed orientations. Check the dimensions or rotation.{" "}
          {c.unplaced.map((p) => p.id).join(", ")}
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
          <p>
            New sheets only ·{" "}
            {baseline.complete
              ? baseline.purchased +
                " sheets" +
                (baseline.spend !== null ? " · " + money(baseline.spend) : "")
              : "Comparison unavailable. Some pieces require existing stock."}
          </p>
        </>
      )}
      <p>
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
            <button aria-pressed={!focus} onClick={() => setFocus(0)}>
              All pieces
            </button>
            {data.requiredPieces.map((_, i) => (
              <button
                key={i}
                aria-pressed={focus === i + 1}
                onClick={() => setFocus(i + 1)}
              >
                Row {i + 1}
              </button>
            ))}
          </div>
          <p>
            All boards use the same scale. Pale areas are remaining space.
            Select a piece to highlight its row.
          </p>
          <div className="boards">
            {c.boards.map((b) => (
              <figure key={b.id}>
                <h3>
                  {b.id} ·{" "}
                  {b.row ? "Reused offcut from row " + b.row : "New sheet"} ·{" "}
                  {size(b.w)} × {size(b.h)} {s.unit}
                </h3>
                <svg
                  viewBox={`0 0 ${b.w} ${b.h}`}
                  style={{ width: (100 * b.w) / scale + "%" }}
                  aria-label={b.id + " cutting layout"}
                  role="img"
                >
                  <rect
                    width={b.w}
                    height={b.h}
                    fill={b.row ? "#d5e6da" : "#f3ead6"}
                  />
                  {b.placements.map((p) => (
                    <g key={p.id} onClick={() => setFocus(p.row)}>
                      <title>
                        {p.id} · {size(p.w)} × {size(p.h)} {s.unit}
                      </title>
                      <rect
                        x={p.x}
                        y={p.y}
                        width={p.w}
                        height={p.h}
                        fill={
                          focus === p.row
                            ? "#9c4217"
                            : b.row
                              ? "#246052"
                              : "#bd8040"
                        }
                        stroke="white"
                        strokeWidth={scale / 600}
                      />
                      <text
                        x={p.x + p.w / 2}
                        y={p.y + p.h / 2}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="white"
                        fontSize={Math.min(p.w / 5, p.h / 3, scale / 28)}
                      >
                        {p.id}
                      </text>
                    </g>
                  ))}
                </svg>
                <figcaption>
                  {b.placements.map((p) => (
                    <button
                      key={p.id}
                      aria-pressed={focus === p.row}
                      onClick={() => setFocus(p.row)}
                    >
                      {p.id} · {size(p.w)} × {size(p.h)} {s.unit}
                      {p.rotated ? " ↻" : ""}
                    </button>
                  ))}
                </figcaption>
              </figure>
            ))}
          </div>
        </>
      )}
      <p>
        Heuristic estimate. Verify stock, trim, kerf, grain and sizes before
        cutting. Existing stock costs ₹0 extra. Labour, taxes, delivery and
        resale are excluded.
      </p>
    </section>
  );
}
