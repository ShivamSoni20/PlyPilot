import { comparePlans } from "./comparison";
import type { Project } from "./measurements";
import { optimize, type Estimate } from "./planner";
import type { Settings } from "./planner/input";

export const HISTORY_LIMIT = 30;

export type ChangeSource =
  | "initial"
  | "manual"
  | "voice"
  | "text"
  | "settings"
  | "demo"
  | "restore";

export type Version = Readonly<{
  id: number;
  project: Project;
  settings: Settings;
  plan: Estimate;
}>;

type FinancialImpact = Readonly<{
  spend: number | null;
  savings: number | null;
  sheets: number | null;
}>;

export type HistoryEntry = Readonly<{
  id: number;
  timestamp: number;
  source: ChangeSource;
  description: string;
  before: Version | null;
  after: Version;
  impact: FinancialImpact;
}>;

export type HistoryState = Readonly<{
  entries: readonly HistoryEntry[];
  // The cursor counts the retained entries applied to the current plan.
  cursor: number;
  nextId: number;
}>;

function freeze<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

export function createHistory(): HistoryState {
  return freeze({ entries: [], cursor: 0, nextId: 1 });
}

export function currentVersion(state: HistoryState): Version | null {
  return state.cursor === 0
    ? (state.entries[0]?.before ?? null)
    : state.entries[state.cursor - 1].after;
}

export function previousVersion(state: HistoryState): Version | null {
  return state.cursor > 0 ? state.entries[state.cursor - 1].before : null;
}

function canonical(value: Project | Settings) {
  return JSON.stringify(value, (_, entry: unknown) => {
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
      return entry;
    }
    const data = entry as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(data)
        .sort()
        .map((key) => [key, data[key]]),
    );
  });
}

export function isCurrentVersion(
  state: HistoryState,
  project: Project,
  settings: Settings,
) {
  const current = currentVersion(state);
  return (
    current !== null &&
    canonical(current.project) === canonical(project) &&
    canonical(current.settings) === canonical(settings)
  );
}

function verifyVersion(
  id: number,
  project: Project,
  settings: Settings,
): Version {
  const input = structuredClone(project);
  const options = structuredClone(settings);
  return freeze({
    id,
    project: input,
    settings: options,
    plan: optimize(input, options),
  });
}

function delta(before: number | null, after: number | null) {
  return before === null || after === null ? null : after - before;
}

export function confirmVersion(
  state: HistoryState,
  project: Project,
  settings: Settings,
  source: ChangeSource,
  timestamp: number,
): HistoryState {
  if (isCurrentVersion(state, project, settings)) return state;
  return recordVersion(state, project, settings, source, timestamp);
}

function recordVersion(
  state: HistoryState,
  project: Project,
  settings: Settings,
  source: ChangeSource,
  timestamp: number,
  title?: string,
): HistoryState {
  const before = currentVersion(state);
  const id = state.nextId;
  const after = verifyVersion(id, project, settings);
  const comparison = before ? comparePlans(before, after) : null;
  const metrics = comparison?.metrics;
  const changes = comparison?.changes ?? [];
  const description =
    [title, ...changes].filter(Boolean).join(" · ") ||
    (before ? "Confirmed updates to the project" : "Created project");
  const entry: HistoryEntry = {
    id,
    before,
    after,
    source,
    timestamp,
    description,
    impact: {
      spend: comparison?.purchaseDelta ?? null,
      savings: metrics
        ? delta(metrics.savings.before, metrics.savings.after)
        : null,
      sheets:
        before && before.plan.chosen.complete && after.plan.chosen.complete
          ? after.plan.chosen.purchased - before.plan.chosen.purchased
          : null,
    },
  };
  const entries = [...state.entries.slice(0, state.cursor), entry].slice(
    -HISTORY_LIMIT,
  );
  return freeze({ entries, cursor: entries.length, nextId: id + 1 });
}

function moveCursor(state: HistoryState, cursor: number): HistoryState {
  if (cursor < 0 || cursor > state.entries.length || cursor === state.cursor) {
    return state;
  }
  const target = currentVersion({ ...state, cursor });
  if (!target) return freeze({ ...state, cursor });

  const checked = verifyVersion(target.id, target.project, target.settings);
  const entries = state.entries.map((entry) => {
    const before = entry.before?.id === checked.id ? checked : entry.before;
    const after = entry.after.id === checked.id ? checked : entry.after;
    return before === entry.before && after === entry.after
      ? entry
      : { ...entry, before, after };
  });
  return freeze({ ...state, entries, cursor });
}

export function undoVersion(state: HistoryState): HistoryState {
  return moveCursor(state, state.cursor - 1);
}

export function redoVersion(state: HistoryState): HistoryState {
  return moveCursor(state, state.cursor + 1);
}

export function restoreVersion(
  state: HistoryState,
  id: number,
  timestamp: number,
): HistoryState {
  const version =
    state.entries.find((entry) => entry.id === id)?.after ??
    state.entries.find((entry) => entry.before?.id === id)?.before;
  if (!version || isCurrentVersion(state, version.project, version.settings))
    return state;
  return recordVersion(
    state,
    version.project,
    version.settings,
    "restore",
    timestamp,
    "Restored version " + version.id,
  );
}
