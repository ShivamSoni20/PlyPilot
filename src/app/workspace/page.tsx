"use client";
import { applyAnswer, canPlan, missing, question } from "@/lib/conversation";
import { planSummary } from "@/lib/summary";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Download,
  Globe,
  FolderOpen,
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
import { Planner } from "@/components/Planner";
import { PlanReview } from "@/components/PlanReview";
import { PrintPlan } from "@/components/PrintPlan";
import { SpokenSummary } from "@/components/SpokenSummary";
import type { SummaryInput } from "@/lib/summary";
import { HistoryBar, type HistoryAction } from "@/components/Review";
import { demoCorrection, correction, sampleOffcut } from "@/lib/demo";
import {
  createHistory,
  confirmVersion,
  currentVersion,
  previousVersion,
  isCurrentVersion,
  undoVersion,
  redoVersion,
  restoreVersion,
  type ChangeSource,
  type HistoryState,
} from "@/lib/history";
import {
  defaults,
  example,
  changeUnit,
  units,
  type Unit,
} from "@/lib/planner/input";
import { convertDimensions } from "@/lib/units";

const sample =
  "Bhai, 45 by 22 inch ke chaar pieces chahiye aur 22 by 22 inch ke do pieces. Sab 18 mm plywood mein chahiye. Mere paas 48 by 24 inch ka 18 mm purana plywood bhi pada hai.";
async function call(path: string, body: FormData | string) {
  const response = await fetch("/api/" + path, {
    method: "POST",
    headers:
      typeof body === "string" ? { "Content-Type": "application/json" } : {},
    body,
    signal: AbortSignal.timeout(60000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    throw Error(
      result?.error ||
        (response.status === 429
          ? "AI request limit reached. Try again shortly or continue manually."
          : "AI is temporarily unavailable. You can continue with manual entry."),
    );
  }
  return result;
}
type Mode = "blank" | "sample";

export default function Home() {
  const [session, setSession] = useState<{ mode: Mode; id: number }>();
  function open(mode: Mode) {
    setSession((previous) => ({ mode, id: (previous?.id ?? 0) + 1 }));
  }

  if (session)
    return (
      <Editor
        key={session.id}
        sampleMode={session.mode === "sample"}
        open={open}
      />
    );

  return (
    <div className="ply-workspace">
      <header>
        <div className="wrap flex items-center">
          <Link className="brand" href="/" aria-label="PlyPilot home">
            <Layers3 /> PlyPilot
          </Link>
        </div>
      </header>
      <main className="project-start">
        <h1>Plan your plywood cuts</h1>
        <p>Start with your measurements or explore a finished example.</p>
        <section>
          <Scissors size={28} />
          <h2>Your project</h2>
          <p>
            Start with an empty cut list. Speak, type or add pieces by hand.
          </p>
          <button className="export-button" onClick={() => open("blank")}>
            <Plus size={18} /> Start New Project
          </button>
        </section>
        <section>
          <Boxes size={28} />
          <h2>Wardrobe panels</h2>
          <p>
            Try a sample with six pieces. Add leftover plywood to see how the
            cost changes.
          </p>
          <button onClick={() => open("sample")}>
            <FolderOpen size={18} /> Open Sample Project
          </button>
        </section>
      </main>
    </div>
  );
}

function Editor({
  sampleMode,
  open,
}: {
  sampleMode: boolean;
  open: (mode: Mode) => void;
}) {
  const [language, setLanguage] = useState<SummaryInput["language"]>("mixed");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [data, setData] = useState<Project>(sampleMode ? example : empty);
  const [decision, setDecision] = useState<Decision>();
  const [active, setActive] = useState(sampleMode);
  const [last, setLast] = useState("");
  const [settings, setSettings] = useState(defaults);
  const [history, setHistory] = useState(() =>
    sampleMode
      ? confirmVersion(createHistory(), example, defaults, "demo", Date.now())
      : createHistory(),
  );
  const [pending, setPending] = useState(false);
  const [origin, setOrigin] = useState<ChangeSource>("manual");
  const [voice, setVoice] = useState(false);
  const [highlight, setRow] = useState(0);
  const current = currentVersion(history);
  const previous = previousVersion(history);
  const plan = pending || busy || text.trim() ? null : current?.plan;
  const summary = plan && planSummary(plan, language);
  const [omitIncomplete, setOmitIncomplete] = useState(false);
  const prompt =
    active && !omitIncomplete ? question(data, language, decision) : "";
  const [fixture, setFixture] = useState(false);
  const [localEdit, setLocalEdit] = useState(false);
  const [demo, setDemo] = useState(sampleMode);
  const questions = review(data, decision ?? "complete").clarificationQuestions;
  const needsReview =
    decision === "correction" ||
    decision === "incompatible" ||
    decision === "ambiguous" ||
    (decision === "missing" && !review(data, "complete").requiresClarification);
  function draft(value: string) {
    setPending(
      !!value.trim() ||
        !isCurrentVersion(history, data, settings) ||
        needsReview,
    );
    if (!value.trim()) setVoice(false);
    setText(value);
  }
  function invalidate(source: ChangeSource) {
    setPending(true);
    setRow(0);
    setOrigin(source);
    setLocalEdit(false);
    setFixture(false);
    setOmitIncomplete(false);
  }
  function restore(state: HistoryState) {
    const version = currentVersion(state);
    setFixture(false);
    setOmitIncomplete(false);
    setHistory(state);
    const source = state.entries.find(
      (entry) => entry.id === version?.id,
    )?.source;
    setDemo(source === "demo" || source === "initial");
    setData(version?.project ?? empty);
    setSettings(version?.settings ?? defaults);
    setActive(!!version);
    setText("");
    setLast("");
    setVoice(false);
    setDecision(undefined);
    setError("");
    setRequestError("");
    setPending(false);
    setLocalEdit(false);
    setOrigin("manual");
    setRow(0);
  }
  function move(action: HistoryAction) {
    if (busy) return;
    try {
      if (pending) restore(history);
      else if (action === "undo") restore(undoVersion(history));
      else if (action === "redo") restore(redoVersion(history));
      else if (typeof action === "number")
        restore(restoreVersion(history, action, Date.now()));
    } catch {
      setError(
        "Version could not be validated. The current order is unchanged.",
      );
    }
  }
  function confirm(
    next: Project,
    options: typeof defaults,
    source: ChangeSource,
  ) {
    try {
      const confirmed = confirmVersion(
        history,
        next,
        options,
        source,
        Date.now(),
      );
      setHistory(confirmed);
      setPending(false);
      setOrigin("manual");
      setRow(0);
      setError("");
      setDecision(undefined);
      if (window.matchMedia("(max-width:850px)").matches)
        requestAnimationFrame(() =>
          document
            .getElementById("plan-review")
            ?.scrollIntoView({ block: "start" }),
        );
    } catch (e) {
      setPending(true);
      setError(
        e instanceof Error ? e.message : "Check measurements and try again.",
      );
    }
  }
  function switchProject(mode: Mode) {
    if (
      (pending || active || history.entries.length || text.trim()) &&
      !window.confirm(
        "This will clear the current cut list and its history. Continue?",
      )
    )
      return;
    open(mode);
    window.scrollTo(0, 0);
  }
  function local(next: Project, options = settings) {
    setDemo(true);
    setRequestError("");
    setSettings(options);
    setData(next);
    setActive(true);
    setLast("");
    setText("");
    setVoice(false);
    setLocalEdit(false);
    confirm(next, options, "demo");
  }
  function start(value: string) {
    setBusy(value);
    if (value) setRequestError("");
  }
  async function extract() {
    start("Extracting");
    try {
      const {
        decision: returnedDecision,
        requiresClarification,
        clarificationQuestions,
        ...values
      } = await call(
        "extract",
        JSON.stringify({
          text,
          previous: active ? data : undefined,
          followUp: !!prompt && decision !== "ambiguous" && !!missing(data),
        }),
      );
      const next = project.parse(values);
      const intent = decisions.parse(returnedDecision);
      if (
        !Array.isArray(clarificationQuestions) ||
        typeof requiresClarification !== "boolean"
      )
        throw Error("Unexpected extraction result.");
      setDemo(false);
      invalidate(voice ? "voice" : "text");
      setDecision(active && intent === "complete" ? "correction" : intent);
      setData(active && intent === "ambiguous" ? data : next);
      setActive(true);
      setLast(text);
      setVoice(false);
      setText("");
    } catch (e) {
      setRequestError(e instanceof Error ? e.message : "Extraction failed.");
    } finally {
      start("");
    }
  }
  function update(next: Project) {
    setDemo(false);
    invalidate("manual");
    if (!project.safeParse(next).success) {
      setError(
        "Use positive sizes and whole quantities up to 10,000. Maximum 40 rows per table.",
      );
      return;
    }
    setError("");
    setData(next);
    setActive(true);
    if (decision === "missing") setDecision(undefined);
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
                  <tr
                    key={i}
                    className={
                      !stock && highlight === i + 1 ? "linked-row" : undefined
                    }
                    onClick={() => {
                      if (!stock && plan) setRow(i + 1);
                    }}
                  >
                    <td>
                      {!stock && plan ? (
                        <button
                          aria-label={"Highlight cut row " + (i + 1)}
                          className="row-focus"
                          aria-pressed={highlight === i + 1}
                          onClick={() => setRow(i + 1)}
                        >
                          {i + 1}
                        </button>
                      ) : (
                        i + 1
                      )}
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
          <Link className="brand" href="/" aria-label="PlyPilot home">
            <Layers3 strokeWidth={2.4} />
            PlyPilot
          </Link>
          <div className="workspace-tab" aria-current="page">
            Workspace
          </div>
          <label className="language">
            <Globe size={16} />
            <select
              disabled={!!busy}
              aria-label="Speech language"
              value={language}
              onChange={(e) =>
                setLanguage(e.target.value as SummaryInput["language"])
              }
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
            <h1>{sampleMode ? "Wardrobe panels" : "Cutting workspace"}</h1>
            {sampleMode && <span>Sample project</span>}
          </div>
          <div className="workspace-actions">
            <button
              disabled={!!busy}
              className="new-job"
              onClick={() => switchProject("blank")}
            >
              <Plus size={16} /> Start New Project
            </button>
            <button disabled={!!busy} onClick={() => switchProject("sample")}>
              <FolderOpen size={16} />
              {sampleMode ? "Restart Sample" : "Open Sample Project"}
            </button>
            <button
              className="export-button"
              disabled={!plan?.chosen.complete}
              onClick={() => window.print()}
            >
              <Download size={17} /> Print / Save PDF
            </button>
          </div>
        </div>
        <HistoryBar state={history} busy={!!busy} dirty={pending} move={move} />
        <div className="jump-controls">
          <a href="#cut-inputs">Edit measurements</a>
          <a href="#plan-review">{plan ? "Review plan" : "Preview"}</a>
          <a href="#sheet-options">Sheet settings</a>
        </div>
        <div className="workspace-columns">
          <aside
            id="cut-inputs"
            className="workspace-sidebar"
            aria-label="Cutting inputs"
          >
            {sampleMode && demo && (
              <div className="demo-actions">
                <>
                  {!pending && (
                    <button
                      disabled={!!busy}
                      onClick={() => {
                        invalidate("demo");
                        setDecision("missing");
                        setData({
                          ...example,
                          availableOffcuts: [
                            { ...sampleOffcut, thicknessMm: null },
                          ],
                        });
                        setLast(
                          "Demo transcript · Four 45 × 22 and two 22 × 22 inch panels in 18 mm plywood. One old 48 × 24 inch plywood board.",
                        );
                        setFixture(true);
                      }}
                    >
                      Try clarification demo
                    </button>
                  )}
                  {!data.availableOffcuts.length && (
                    <button
                      disabled={!!busy || pending}
                      onClick={() =>
                        local({
                          ...data,
                          availableOffcuts: [sampleOffcut],
                        })
                      }
                    >
                      Add 48 × 24 inch offcut
                    </button>
                  )}
                  {data.availableOffcuts.length === 1 &&
                    data.availableOffcuts[0].thicknessMm === 18 && (
                      <button
                        disabled={!!busy || pending}
                        onClick={() => {
                          local(demoCorrection(data));
                          setLocalEdit(true);
                        }}
                      >
                        Apply 12 mm correction
                      </button>
                    )}
                  <small>
                    Local demo · Example edits run on this device. Voice and
                    text extraction use Sarvam.
                  </small>
                  {localEdit && (
                    <p className="fixture">
                      Sample correction · “{correction}”
                    </p>
                  )}
                </>
              </div>
            )}
            <section className="card request">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h2>{active ? "Update requirements" : "Describe your cuts"}</h2>
                {sampleMode && (
                  <button
                    className="link"
                    disabled={!!busy}
                    onClick={() =>
                      draft(
                        active && data.availableOffcuts.length
                          ? correction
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
                )}
              </div>
              {prompt && (
                <div className="follow-up" role="status">
                  {fixture && <p>{last}</p>}
                  <strong id="follow-up" lang={language === "hi" ? "hi" : "en"}>
                    {prompt}
                  </strong>
                  <p>
                    Speak or type one answer below, or edit the row directly.
                  </p>
                  {fixture && (
                    <button
                      disabled={!!busy || !!text.trim()}
                      onClick={() => {
                        const answer = "Woh 12 mm ka hai.";
                        const next = applyAnswer(
                          { text: answer, previous: data, followUp: true },
                          { availableOffcuts: [{ index: 0, thicknessMm: 12 }] },
                        );
                        update(next);
                        setDecision("correction");
                        setLast("Demo answer · " + answer);
                      }}
                    >
                      Use demo answer · 12 mm
                    </button>
                  )}
                </div>
              )}
              <textarea
                aria-describedby={prompt ? "follow-up" : undefined}
                maxLength={3000}
                disabled={!!busy}
                aria-label="Cutting request"
                value={text}
                onChange={(e) => draft(e.target.value)}
                placeholder={
                  prompt
                    ? "Your answer…"
                    : active
                      ? "Add a piece or correct a measurement…"
                      : "e.g. Mujhe 18 mm plywood mein 36 by 24 inch ke 4 pieces chahiye…"
                }
              />
              <div className="request-voice">
                <Voice
                  disabled={!!busy}
                  busy={start}
                  fail={setRequestError}
                  send={async (file) => {
                    const form = new FormData();
                    form.append("file", file);
                    form.append("language", language);
                    const result = await call("transcribe", form);
                    if (
                      typeof result.transcript !== "string" ||
                      !result.transcript.trim()
                    )
                      throw Error("No speech detected.");
                    setVoice(true);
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
              {prompt &&
                data.requiredPieces.length > 0 &&
                missing(data)?.group === "availableOffcuts" && (
                  <button
                    disabled={!!busy || !!text.trim()}
                    onClick={() => setOmitIncomplete(true)}
                  >
                    Exclude incomplete offcuts
                  </button>
                )}
              {text && (
                <button
                  disabled={!!busy}
                  onClick={() => {
                    draft("");
                    setRequestError("");
                  }}
                >
                  Clear request
                </button>
              )}
              {requestError && (
                <p role="alert" className="warn">
                  {requestError}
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
                  {questions.length && !omitIncomplete ? (
                    <p className="warn">
                      <TriangleAlert size={17} />
                      {prompt || questions.join(" ")}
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
                disabled={
                  !!busy ||
                  !!text.trim() ||
                  (!omitIncomplete && !!missing(data))
                }
                onClick={() => setDecision(undefined)}
              >
                Confirm reviewed sizes and quantities
              </button>
            )}
            {text.trim() && (
              <p className="warn">Apply or clear the draft before planning.</p>
            )}
            {pending && (
              <div className="draft-banner" role="status">
                {needsReview
                  ? "Review changes before planning."
                  : "Draft changes. Optimize layout to confirm and compare."}
              </div>
            )}
            {error && (
              <p role="alert" className="warn">
                {error}
              </p>
            )}
            <Planner
              settings={settings}
              disabled={!canPlan(data, text, busy, needsReview, omitIncomplete)}
              onChange={(s) => {
                setSettings(s);
                invalidate("settings");
              }}
              confirm={() => confirm(data, settings, origin)}
            />
          </aside>
          <div className="workspace-canvas" id="plan-review">
            {plan && current ? (
              <>
                {summary && (
                  <SpokenSummary
                    key={current.id + ":" + language}
                    input={summary}
                  />
                )}
                <PlanReview
                  key={current.id}
                  current={current}
                  previous={previous}
                  focus={highlight}
                  onFocus={setRow}
                />
              </>
            ) : (
              <>
                <div className="canvas-toolbar">
                  <h2>Cutting layout</h2>
                </div>
                <Drawing data={data} />
                <p className="canvas-empty-note">
                  Review the sizes and optimize the layout to confirm this
                  draft.
                </p>
              </>
            )}
          </div>
        </div>
      </main>
      <PrintPlan version={plan?.chosen.complete ? current : null} />
    </div>
  );
}
