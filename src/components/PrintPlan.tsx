import { formatMoney } from "@/lib/comparison";
import type { Version } from "@/lib/history";
import { units } from "@/lib/units";

export function PrintPlan({ version }: { version: Version | null }) {
  if (!version?.plan.chosen.complete) {
    return (
      <article className="print-plan">
        <h1>PlyPilot</h1>
        <p>Confirm a complete layout before printing a purchase estimate.</p>
      </article>
    );
  }

  const { id, project, settings, plan } = version;
  const { chosen, baseline, savings, skipped } = plan;
  const amount = (value: number | null) =>
    value === null ? "Unavailable" : formatMoney(value);
  const size = (microns: number) =>
    Number((microns / units[settings.unit]).toFixed(6));

  return (
    <article className="print-plan" aria-label="Printable cutting plan">
      <header>
        <h1>PlyPilot cutting plan</h1>
        <p>
          Confirmed version {id} · {project.material} · {project.thicknessMm} mm
        </p>
      </header>
      <dl className="print-totals">
        <div>
          <dt>New sheets</dt>
          <dd>{chosen.purchased}</dd>
        </div>
        <div>
          <dt>Offcuts used</dt>
          <dd>{chosen.offcuts}</dd>
        </div>
        <div>
          <dt>Purchase estimate</dt>
          <dd>{amount(chosen.spend)}</dd>
        </div>
        <div>
          <dt>Estimated spend avoided</dt>
          <dd>{amount(savings)}</dd>
        </div>
      </dl>
      <p>
        New stock only ·{" "}
        {baseline.complete
          ? `${baseline.purchased} sheets · ${amount(baseline.spend)}`
          : "No complete layout found"}
        . Utilization · {(100 * chosen.utilization).toFixed(2)}%.
      </p>
      <p>
        New sheet · {settings.length} × {settings.width} {settings.unit} ·{" "}
        {amount(
          settings.price === null ? null : Math.round(settings.price * 100),
        )}{" "}
        per sheet · {settings.kerf} mm kerf · Rotation{" "}
        {settings.rotate ? "on" : "off"}
      </p>
      <p>
        Estimate assumes zero edge trim and zero incremental cost for existing
        stock. Labour, taxes, delivery and resale are excluded. Verify sizes,
        grain, stock and blade allowance before cutting.
      </p>
      <h2>Cut list · {project.unit}</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Row</th>
            <th scope="col">Length</th>
            <th scope="col">Width</th>
            <th scope="col">Quantity</th>
          </tr>
        </thead>
        <tbody>
          {project.requiredPieces.map((row, index) => (
            <tr key={index}>
              <td>{index + 1}</td>
              <td>{row.length}</td>
              <td>{row.width}</td>
              <td>{row.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {skipped.length > 0 && (
        <>
          <h2>Stock left out</h2>
          <ul>
            {skipped.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        </>
      )}
      <h2>Board layouts</h2>
      <p>
        Solid outlines are finished parts. Dashed outer outlines indicate the
        full board.
      </p>
      {chosen.boards.map((board) => {
        const scale = Math.max(board.w, board.h) / 1000;
        const width = board.w / scale;
        const height = board.h / scale;
        return (
          <section key={board.id} className="print-board">
            <h3>
              {board.id} ·{" "}
              {board.row ? `Reused offcut from row ${board.row}` : "New sheet"}{" "}
              · {size(board.w)} × {size(board.h)} {settings.unit}
            </h3>
            <svg
              viewBox={`-5 -5 ${width + 10} ${height + 10}`}
              role="img"
              aria-label={`Cutting layout for ${board.id}`}
            >
              <rect
                width={width}
                height={height}
                fill="white"
                stroke="black"
                strokeDasharray="10 5"
                strokeWidth={3}
              />
              {board.placements.map((part) => {
                const x = part.x / scale,
                  y = part.y / scale,
                  w = part.w / scale,
                  h = part.h / scale;
                const font = Math.min(28, h / 2, w / (part.id.length + 1));
                return (
                  <g key={part.id}>
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      fill={board.row ? "#eaf1e1" : "#fbf0da"}
                      stroke="#24342a"
                      strokeWidth={2}
                    />
                    <text
                      x={x + w / 2}
                      y={y + h / 2}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={font}
                    >
                      {part.id}
                    </text>
                  </g>
                );
              })}
            </svg>
            <ul className="print-parts">
              {board.placements.map((part) => (
                <li key={part.id}>
                  {part.id} · {size(part.w)} × {size(part.h)} {settings.unit}
                  {part.rotated ? " · Rotated" : ""}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </article>
  );
}
