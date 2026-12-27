import { useState } from "react";
import { comparePlans, formatMoney } from "@/lib/comparison";
import { currentVersion, type HistoryState, type Version } from "@/lib/history";
import { History, Redo2, Undo2 } from "lucide-react";

function impact(delta: number | null) {
  if (delta === null) return "No cost comparison";
  return delta === 0
    ? "No change in spend"
    : (delta > 0 ? "↑ Increase " : "↓ Decrease ") +
        formatMoney(Math.abs(delta));
}
function tone(delta: number | null) {
  return delta === null
    ? "caution"
    : delta > 0
      ? "increase"
      : delta < 0
        ? "decrease"
        : "";
}
export type HistoryAction = "undo" | "redo" | "discard" | number;
export function HistoryBar({
  state,
  dirty,
  busy,
  move,
}: {
  state: HistoryState;
  dirty: boolean;
  busy: boolean;
  move: (action: HistoryAction) => void;
}) {
  const [opened, setOpened] = useState(false);
  const current = currentVersion(state);
  const anchor = state.entries[0]?.before;
  return (
    <section className="revisions" aria-label="Plan history">
      <div className="history-tools">
        <button
          disabled={busy || (!dirty && !state.cursor)}
          onClick={() => move("undo")}
        >
          <Undo2 size={17} />
          {dirty ? "Discard draft" : "Undo"}
        </button>
        <button
          disabled={busy || dirty || state.cursor === state.entries.length}
          onClick={() => move("redo")}
        >
          <Redo2 size={17} />
          Redo
        </button>
        <details onToggle={(event) => setOpened(event.currentTarget.open)}>
          <summary>
            <History size={17} />
            History ({state.entries.length})
          </summary>
          <div className="timeline">
            <p>Last 30 confirmed changes · This tab only</p>
            {dirty && (
              <p className="caution">
                Discard or confirm the draft before restoring.
              </p>
            )}
            {state.entries
              .slice()
              .reverse()
              .map((entry) => (
                <article key={entry.id}>
                  <div className="history-heading">
                    <b>
                      V{entry.id} · {entry.source}
                      {current?.id === entry.id
                        ? " · Current"
                        : entry.id > (current?.id ?? 0)
                          ? " · Undone"
                          : ""}
                    </b>
                    {opened && (
                      <time dateTime={new Date(entry.timestamp).toISOString()}>
                        {new Date(entry.timestamp).toLocaleString("en-IN")}
                      </time>
                    )}
                  </div>
                  <p>{entry.description}</p>
                  <div className="history-heading">
                    <span className={tone(entry.impact.spend)}>
                      {entry.before
                        ? impact(entry.impact.spend)
                        : "Initial plan"}
                    </span>
                    <button
                      disabled={busy || dirty || current?.id === entry.id}
                      onClick={() => move(entry.id)}
                    >
                      Restore V{entry.id}
                    </button>
                  </div>
                </article>
              ))}
            {anchor && (
              <button
                disabled={busy || dirty || current?.id === anchor.id}
                onClick={() => move(anchor.id)}
              >
                Restore starting version V{anchor.id}
              </button>
            )}
          </div>
        </details>
        <span role="status">
          {dirty
            ? "Draft · Confirm to recalculate"
            : current
              ? "Confirmed · V" + current.id
              : "No confirmed version"}
        </span>
      </div>
    </section>
  );
}

export function Comparison({
  before,
  after,
  compact = false,
}: {
  before: Version;
  after: Version;
  compact?: boolean;
}) {
  const {
    metrics: m,
    purchaseDelta,
    changes,
    newlyExcluded,
    explanations,
  } = comparePlans(before, after);
  const percent = (v: number) => (v * 100).toFixed(2) + "%";
  const price = (v: number | null) =>
    v === null ? "Unavailable" : formatMoney(v);
  const a = before.plan.chosen,
    b = after.plan.chosen;
  const rows = [
    [
      "New sheets",
      a.complete ? m.sheets.before : "Partial",
      b.complete ? m.sheets.after : "Partial",
    ],
    ["Offcuts used", m.offcuts.before, m.offcuts.after],
    [
      "Purchase estimate",
      price(m.purchaseCost.before),
      price(m.purchaseCost.after),
    ],
    ["Savings vs new only", price(m.savings.before), price(m.savings.after)],
    [
      "Utilization",
      percent(m.utilization.before),
      percent(m.utilization.after),
    ],
    [
      "Pieces placed",
      m.placed.before + " / " + (m.placed.before + a.unplaced.length),
      m.placed.after + " / " + (m.placed.after + b.unplaced.length),
    ],
  ];
  return (
    <section className="difference" aria-label="Confirmed changes">
      <div className="delta-heading">
        <b>
          V{before.id} → V{after.id}
        </b>
        <strong className={tone(purchaseDelta)}>{impact(purchaseDelta)}</strong>
      </div>
      {newlyExcluded.map((x) => (
        <p className="caution" key={x.label}>
          ⚠ Newly excluded · {x.reason}
        </p>
      ))}
      {explanations
        .filter((line) => !newlyExcluded.some((x) => line.includes(x.reason)))
        .map((line) => (
          <p key={line}>{line}</p>
        ))}
      {compact ? (
        <details>
          <summary>What changed ({changes.length})</summary>
          <ul>
            {changes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      ) : (
        <>
          <table aria-label="Purchase comparison">
            <thead>
              <tr>
                <th>Measure</th>
                <th>Previous</th>
                <th>Current</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, old, next]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{old}</td>
                  <td>{next}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Confirmed edits</h3>
          <ul>
            {changes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
