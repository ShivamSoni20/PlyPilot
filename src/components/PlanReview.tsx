import { useState } from "react";
import { Layout } from "./Planner";
import { Comparison } from "./Review";
import type { Version } from "@/lib/history";

type Props = {
  current: Version;
  previous: Version | null;
  focus: number;
  onFocus: (row: number) => void;
};
export function PlanReview({ current, previous, focus, onFocus }: Props) {
  const [view, changeView] = useState<
    "Current plan" | "Previous plan" | "Compare plans"
  >("Current plan");
  const zoom = useState(100);
  const comparing = view === "Compare plans";
  const scale = Math.max(
    1,
    ...[previous, current].flatMap(
      (v) => v?.plan.chosen.boards.map((b) => b.w) ?? [],
    ),
  );
  return (
    <>
      <div
        className="review-tabs"
        role="group"
        aria-label="Confirmed plan views"
      >
        {(["Current plan", "Previous plan", "Compare plans"] as const).map(
          (name) => (
            <button
              key={name}
              disabled={name !== "Current plan" && !previous}
              aria-pressed={view === name}
              onClick={() => changeView(name)}
            >
              {name}
            </button>
          ),
        )}
      </div>
      {!previous && (
        <p className="first-plan">
          Confirm a change to compare it with this version.
        </p>
      )}
      {previous && view !== "Previous plan" && (
        <Comparison before={previous} after={current} compact={!comparing} />
      )}
      <div className={comparing ? "plan-pair" : "plan-single"}>
        {previous && view !== "Current plan" && (
          <article className="prior-plan">
            <h2>Previous plan · V{previous.id}</h2>
            <Layout
              plan={previous.plan}
              data={previous.project}
              settings={previous.settings}
              sharedWidth={comparing ? scale : undefined}
              sharedZoom={comparing ? zoom : undefined}
            />
          </article>
        )}
        {view !== "Previous plan" && (
          <article>
            {comparing && <h2>Current plan · V{current.id}</h2>}
            <Layout
              plan={current.plan}
              data={current.project}
              settings={current.settings}
              row={focus}
              onRow={onFocus}
              sharedWidth={comparing ? scale : undefined}
              sharedZoom={comparing ? zoom : undefined}
            />
          </article>
        )}
      </div>
    </>
  );
}
