"use client";
import { useState } from "react";
import {
  ArrowRight,
  Download,
  Globe,
  RotateCcw,
  Sparkles,
  Layers3,
  Scissors,
  Boxes,
  Trash2,
  Plus,
  TriangleAlert,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import {
  project,
  empty,
  review,
  decisions,
  compatibility,
  type Decision,
  type Project,
} from "@/lib/measurements";
import Voice from "@/components/Voice";
import { Drawing } from "@/components/Drawing";
import { Layout, Planner } from "@/components/Planner";
import {
  defaults,
  example,
  changeUnit,
  units,
  type Unit,
} from "@/lib/planner/input";
import { convertDimensions } from "@/lib/units";
import { planProject, type Estimate } from "@/lib/planner";

const sample =
  "Bhai, 45 by 22 inch ke chaar pieces chahiye aur 22 by 22 inch ke do pieces. Sab 18 mm plywood mein chahiye. Mere paas 48 by 24 inch ka 18 mm purana plywood bhi pada hai.";
const sampleOffcut = {
  length: 48,
  width: 24,
  quantity: 1,
  unit: "inch",
  material: "plywood",
  thicknessMm: 18,
} as const;
const sampleProject: Project = { ...example, availableOffcuts: [sampleOffcut] };
async function call(path: string, body: FormData | string) {
  const response = await fetch("/api/" + path, {
    method: "POST",
    headers:
      typeof body === "string" ? { "Content-Type": "application/json" } : {},
    body,
    signal: AbortSignal.timeout(60000),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Please retry.");
  return result;
}
export default function Home() {
  const [language, setLanguage] = useState("mixed");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [data, setData] = useState<Project>(sampleProject);
  const [decision, setDecision] = useState<Decision>();
  const [active, setActive] = useState(true);
  const [last, setLast] = useState("");
  const [settings, setSettings] = useState(defaults);
  const [plan, setPlan] = useState<Estimate | null>(() =>
    planProject(sampleProject, defaults),
  );
  const [demo, setDemo] = useState(true);
  const questions = review(data, decision ?? "complete").clarificationQuestions;
  const needsReview = decision === "ambiguous" ||
    (decision === "missing" && !review(data, "complete").requiresClarification);
  function draft(value: string) {
    setPlan(null);
    setText(value);
  }
  function start(value: string) {
    setBusy(value);
    if (value) setError("");
  }
  async function extract() {
    start("Extracting");
    try {
      const {
        decision,
        requiresClarification,
        clarificationQuestions,
        ...values
      } = await call(
        "extract",
        JSON.stringify({ text, previous: active ? data : undefined }),
      );
      const next = project.parse(values);
      const intent = decisions.parse(decision);
      if (
        !Array.isArray(clarificationQuestions) ||
        typeof requiresClarification !== "boolean"
      )
        throw Error("Unexpected extraction result.");
      setPlan(null);
      setDecision(intent);
      setData(next);
      setActive(true);
      setLast(text);
      setText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraction failed.");
    } finally {
      start("");
    }
  }
  function update(next: Project) {
    setPlan(null);
    if (!project.safeParse(next).success) {
      setError(
        "Use positive sizes and whole quantities up to 10,000. Maximum 40 rows per table.",
      );
      return;
    }
    setError("");
    setData(next);
    setActive(true);
    if (decision !== "ambiguous") setDecision(undefined);
  }
  function table(key: "requiredPieces" | "availableOffcuts") {
    const stock = key === "availableOffcuts";
    const rows = data[key];
    return (
      <section className={stock ? "card list stock" : "card list cut-list"}>
        <div className="flex items-center justify-between">
          <h2>
            {stock ? <Boxes /> : <Scissors />}
            {stock ? "Leftover stock" : "Cut list"}{" "}
            <span className="count">{rows.length}</span>
          </h2>
          <button
            disabled={!!busy}
            className="link"
            onClick={() => {
              const row = { length: null, width: null, quantity: null };
              update({
                ...data,
                [key]: [...rows, stock ? { ...row, thicknessMm: null } : row],
              });
            }}
          >
            <Plus size={16} />
            Add {stock ? "offcut" : "piece"}
          </button>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Length</th>
                <th>Width</th>
                <th>Qty</th>
                {stock ? (
                  <>
                    <th>mm</th>
                    <th>Material</th>
                    <th>Unit</th>
                    <th>Compatibility</th>
                  </>
                ) : (
                  <th>Unit</th>
                )}
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const offcut = data.availableOffcuts[i];
                const status = stock ? compatibility(data, offcut) : "";
                function edit(field: string, value: string | number | null) {
                  update({
                    ...data,
                    [key]: rows.map((r, j) =>
                      i === j ? { ...r, [field]: value } : r,
                    ),
                  });
                }
                const missing = Object.entries(row)
                  .filter(([, value]) => value === null)
                  .map(([name]) =>
                    name === "thicknessMm" ? "thickness" : name,
                  );
                return (
                  <tr key={i}>
                    <td>
                      {i + 1}
                      {missing.length > 0 && (
                        <small className="row-note">
                          Needs {missing.join(", ")}
                        </small>
                      )}
                    </td>
                    {(stock
                      ? ["length", "width", "quantity", "thicknessMm"]
                      : ["length", "width", "quantity"]
                    ).map((field) => (
                      <td key={field}>
                        <input
                          disabled={!!busy}
                          type="number"
                          min="0"
                          step={field === "quantity" ? 1 : "any"}
                          aria-label={key + " " + (i + 1) + " " + field}
                          placeholder="—"
                          value={row[field as keyof typeof row] ?? ""}
                          onChange={(e) =>
                            edit(
                              field,
                              e.target.value ? Number(e.target.value) : null,
                            )
                          }
                        />
                      </td>
                    ))}
                    {stock ? (
                      <>
                        <td>
                          <input
                            aria-label={"Offcut material " + (i + 1)}
                            disabled={!!busy}
                            value={offcut.material ?? ""}
                            placeholder={
                              offcut.material === null
                                ? "Unknown"
                                : (data.material ?? "Material")
                            }
                            onChange={(e) =>
                              edit("material", e.target.value || null)
                            }
                          />
                        </td>
                        <td>
                          <select
                            aria-label={"Offcut unit " + (i + 1)}
                            disabled={!!busy}
                            value={
                              offcut.unit === undefined
                                ? "inherit"
                                : (offcut.unit ?? "")
                            }
                            onChange={(e) => {
                              const from =
                                offcut.unit === undefined
                                  ? data.unit
                                  : offcut.unit;
                              const to =
                                e.target.value === "inherit"
                                  ? data.unit
                                  : (e.target.value as Unit);
                              if (!to) return;
                              update({
                                ...data,
                                availableOffcuts: data.availableOffcuts.map(
                                  (o, j) =>
                                    i !== j
                                      ? o
                                      : {
                                          ...convertDimensions(o, from, to),
                                          unit:
                                            e.target.value === "inherit"
                                              ? undefined
                                              : to,
                                        },
                                ),
                              });
                            }}
                          >
                            <option value="inherit">
                              Project ({data.unit ?? "?"})
                            </option>
                            <option disabled value="">
                              Unknown
                            </option>
                            {Object.keys(units).map((u) => (
                              <option key={u}>{u}</option>
                            ))}
                          </select>
                        </td>
                        <td className={status === "Compatible" ? "ok" : "warn"}>
                          {plan?.chosen.boards.some((b) => b.row === i + 1)
                            ? "In use"
                            : status}
                        </td>
                      </>
                    ) : (
                      <td>{data.unit ?? "?"}</td>
                    )}
                    <td>
                      <button
                        className="link"
                        aria-label={"Delete " + key + " " + (i + 1)}
                        disabled={!!busy}
                        onClick={() =>
                          update({
                            ...data,
                            [key]: rows.filter((_, j) => i !== j),
                          })
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <p className="empty">
            {stock
              ? "No offcuts added yet."
              : "Extract a request or add a piece manually."}
          </p>
        )}
      </section>
    );
  }
  return (
    <div className="ply-workspace">
      <header>
        <div className="wrap flex items-center justify-between">
          <div className="brand">
            <Layers3 strokeWidth={2.4} />
            PlyPilot
          </div>
          <div className="workspace-tab" aria-current="page">
            Workspace
          </div>
          <label className="language">
            <Globe size={16} />
            <select
              disabled={!!busy}
              aria-label="Speech language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="mixed">Hinglish</option>
              <option value="hi">हिन्दी</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
      </header>
      <main className="workspace-main">
        <div className="heading flex justify-between items-center">
          <div className="workspace-title">
            <h1>{demo ? "Wardrobe panels" : "Cutting workspace"}</h1>
            {demo && <span>Sample project</span>}
          </div>
          <div className="workspace-actions">
            <button
              disabled={!!busy}
              className="link"
              onClick={() => {
                setPlan(null);
                setSettings(defaults);
                setDemo(false);
                setData(empty);
                setActive(false);
                setDecision(undefined);
                setText("");
                setLast("");
                setError("");
              }}
            >
              <RotateCcw size={16} />
              Reset project
            </button>
            <button
              className="export-button"
              disabled={!plan?.chosen.complete}
              onClick={() => window.print()}
            >
              <Download size={17} /> Export plan
            </button>
          </div>
        </div>
        <div className="workspace-columns">
          <aside className="workspace-sidebar" aria-label="Cutting inputs">
            <div className="demo-actions">
              <button
                disabled={!!busy}
                onClick={() => {
                  setSettings(defaults);
                  setText("");
                  setLast("");
                  setDecision(undefined);
                  setDemo(true);
                  update(example);
                }}
              >
                Load local example
              </button>
              {demo && (
                <>
                  {!data.availableOffcuts.length && (
                    <button
                      disabled={!!busy}
                      onClick={() =>
                        update({
                          ...data,
                          availableOffcuts: [sampleOffcut],
                        })
                      }
                    >
                      Add 48 × 24 inch offcut
                    </button>
                  )}
                </>
              )}
            </div>
            <section className="card request">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h2>{active ? "Update requirements" : "Describe your cuts"}</h2>
                <button
                  className="link"
                  disabled={!!busy}
                  onClick={() =>
                    draft(
                      active && data.availableOffcuts.length
                        ? "Arre purana wala 18 mm nahi, 12 mm ka hai."
                        : sample,
                    )
                  }
                >
                  <Sparkles size={15} />
                  Try sample{" "}
                  {active && data.availableOffcuts.length
                    ? "correction"
                    : "request"}
                </button>
              </div>
              <textarea
                maxLength={3000}
                disabled={!!busy}
                aria-label="Cutting request"
                value={text}
                onChange={(e) => draft(e.target.value)}
                placeholder={
                  active
                    ? "Add a piece or correct a measurement…"
                    : "e.g. Mujhe 18 mm plywood mein 36 by 24 inch ke 4 pieces chahiye…"
                }
              />
              <div className="request-voice">
                <Voice
                  disabled={!!busy}
                  busy={start}
                  fail={setError}
                  send={async (file) => {
                    const form = new FormData();
                    form.append("file", file);
                    form.append("language", language);
                    const result = await call("transcribe", form);
                    draft((text + " " + result.transcript).trim());
                  }}
                />
                <small>Up to 30s · 5 MB</small>
              </div>
              <button
                className="primary"
                disabled={!!busy || !text.trim()}
                onClick={extract}
              >
                {busy ? (
                  <>
                    <LoaderCircle className="animate-spin" size={18} />
                    {busy}…
                  </>
                ) : (
                  <>
                    {active ? "Update requirements" : "Extract requirements"}
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
              {error && (
                <p role="alert" className="warn">
                  {error}
                </p>
              )}
              {last && (
                <details>
                  <summary>Last request</summary>
                  {last}
                </details>
              )}
            </section>
            {active && (
              <section className="card summary">
                <h2>Material</h2>
                <fieldset disabled={!!busy} className="flex gap-4 flex-wrap">
                  <label>
                    Material
                    <input
                      value={data.material ?? ""}
                      placeholder="Unknown"
                      onChange={(e) =>
                        update({ ...data, material: e.target.value || null })
                      }
                    />
                  </label>
                  <label>
                    Thickness (mm)
                    <input
                      type="number"
                      value={data.thicknessMm ?? ""}
                      placeholder="—"
                      onChange={(e) =>
                        update({
                          ...data,
                          thicknessMm: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                    />
                  </label>
                  <label>
                    Size unit
                    <select
                      value={data.unit ?? ""}
                      onChange={(e) =>
                        update(changeUnit(data, e.target.value as Unit))
                      }
                    >
                      <option disabled value="">
                        Unknown
                      </option>
                      {Object.keys(units).map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
                  </label>
                </fieldset>
                <div role="status">
                  {questions.length ? (
                    <p className="warn">
                      <TriangleAlert size={17} />
                      {questions.join(" ")}
                    </p>
                  ) : (
                    <p className="ok">
                      <CheckCircle2 size={17} />
                      {decision === "correction"
                        ? "Correction applied"
                        : "Required measurements complete"}
                    </p>
                  )}
                  {data.availableOffcuts.map((o, i) => {
                    const status = compatibility(data, o);
                    return status !== "Compatible" &&
                      status !== "Check material" ? (
                      <p className="warn" key={i}>
                        Offcut {i + 1} cannot be used. {status}.
                      </p>
                    ) : null;
                  })}
                </div>
              </section>
            )}
            {table("requiredPieces")}
            {table("availableOffcuts")}
            {needsReview && (
              <button
                className="link"
                disabled={!!busy || !!text.trim()}
                onClick={() => setDecision(undefined)}
              >
                Confirm reviewed sizes and quantities
              </button>
            )}
            {text.trim() && (
              <p className="warn">Apply or clear the draft before planning.</p>
            )}
            <Planner
              data={data}
              settings={settings}
              disabled={!!busy || !!text.trim() || needsReview}
              onChange={(s) => {
                setSettings(s);
                setPlan(null);
              }}
              setPlan={setPlan}
            />
          </aside>
          <div className="workspace-canvas">
            {plan ? (
              <Layout plan={plan} settings={settings} data={data} />
            ) : (
              <>
                <div className="canvas-toolbar">
                  <h2>Cutting layout</h2>
                </div>
                <Drawing data={data} />
                <p className="canvas-empty-note">
                  Review the sizes, then optimize to see the sheet layout and
                  purchase estimate.
                </p>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
