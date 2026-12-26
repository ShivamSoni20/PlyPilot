# PlyPilot | Product requirements

**Owner** Shivam Soni · **Version** 1.0 · **Date** 26 December 2026
**Track** Save More Money · [Repository](https://github.com/ShivamSoni20/PlyPilot) · [Event FAQ](https://www.sarvam.ai/year-end-hackathon/faq)

## 1. Product decision

Help a carpenter answer “Kitni nayi sheets khareedni padengi?” before placing a plywood order. A workshop can describe a job in Hinglish, review every measurement, add leftover material and see which new purchases it can avoid. A contractor can check the estimate against a visual layout before approving it.

The first release supports one material and thickness per job, rectangular parts, identical new sheets and rectangular offcuts. A user can finish a manual estimate without an account, microphone, paid integration or API key. The plan is a purchase estimate. A workshop must verify actual stock, grain, trimming, blade allowance and dimensions before cutting.

**Primary outcome:** a verified complete layout with an estimated purchase cost and a reproducible comparison using the same job without offcuts. Saving zero is a valid outcome.

## 2. What exists

The [README](https://github.com/ShivamSoni20/PlyPilot/blob/main/README.md), [architecture](https://github.com/ShivamSoni20/PlyPilot/blob/main/ARCHITECTURE.md), [workspace](https://github.com/ShivamSoni20/PlyPilot/blob/main/src/app/page.tsx) and [measurement model](https://github.com/ShivamSoni20/PlyPilot/blob/main/src/lib/measurements.ts) document Checkpoint 1. This baseline is a code review. Live API success remains unverified.

- Saaras v4 transcribes short clips. Sarvam 105B extracts structured changes. Prism classifies requests. The user can edit the transcript and tables, correct rows and reset the session.
- Zod validates the project. TypeScript checks material and thickness. The current preview scales each piece independently. The unit selector relabels values. Project state lives in one tab.
- No sheet packing or savings calculation exists in that baseline. Keep calculation settings separate from the strict AI project schema.

## 3. The one-minute demo

1. Load a clearly labelled local example or say “Bhai, 45 by 22 inch ke chaar pieces chahiye aur 22 by 22 ke do pieces. Sab 18 mm plywood mein chahiye.”
2. Confirm the order and use the example settings below. Find a complete plan with new stock alone.
3. Add “Mere paas 48 by 24 inch ka 18 mm plywood ka tukda bhi hai.” Show the two square pieces moving onto it.
4. Say “Arre, purana wala 18 mm nahi, 12 mm ka hai.” Retain all six pieces. Exclude the offcut and refresh the purchase estimate. The manual edit must produce the same result.

**Order:** four 45 × 22 inch panels and two 22 × 22 inch panels, all 18 mm thick.

**Example assumptions:** 96 × 48 inch new sheets, ₹2,400 each, 3 mm kerf (material removed by the blade), rotation disabled, zero edge trim. The example price and kerf are editable estimates. Dimensions are inches unless labelled otherwise.

| Stock available | Expected purchase | New spend | Estimated spend avoided |
| --- | ---: | ---: | ---: |
| None | 2 sheets | ₹4,800 | ₹0 |
| One compatible 48 × 24 offcut | 1 sheet | ₹2,400 | ₹2,400 |
| Same offcut corrected to 12 mm | 2 sheets | ₹4,800 | ₹0 |

**Independent check.** The order covers 4,928 in², more than one 4,608 in² sheet. Four large panels fit in a two-by-two layout within 96 × 48 inches. The two small panels fit side by side within 48 × 24 inches. Both layouts leave room for the example kerf. Reusing stock reduces new spend even though the finished area stays constant.

## 4. Release requirements

| ID | Priority | User-visible behavior |
| --- | --- | --- |
| R1 | P0 | Record, upload or type measurements. Review and edit quantities and units. Show unresolved fields beside their rows. Preserve the last valid job after an API error. |
| R2 | P0 | Set new sheet length, width and unit, unit price in INR, kerf in mm and whether 90° rotation is allowed. Explain the effect on grain. Default rotation off. Keep thickness and kerf in mm. |
| R3 | P0 | Generate a plan from confirmed data. Identify each physical part and source board. Show skipped stock and explain exclusions. Never use more offcuts than supplied. |
| R4 | P0 | Draw the plan as labelled SVG sheets at one shared scale. Distinguish new stock, reused stock and remaining space using text as well as color. Link each placement to its original row. |
| R5 | P0 | Show sheets to buy, spend, avoided spend, used offcuts and material utilization. Reveal the new-only baseline. Warn when some parts remain unplaced. |
| R6 | P0 | Refresh or invalidate the plan on manual edits, voice corrections, settings changes and reset. Hide old totals immediately. Provide an explicit action to recalculate if needed. |
| R7 | P1 | Let users select a row to highlight all copies, compare before and after a correction, and undo the last change. |
| R8 | P1 | Offer a spoken readback of confirmed figures with Bulbul and translated labels where tested. Generate a printable sheet-by-sheet estimate with settings, exclusions and assumptions. |

## 5. Planning rules

### Inputs and validation

- Required rows need positive dimensions and whole quantities. Require a known unit, material and thickness. Reject invalid sheet sizes, non-finite numbers, negative kerf and negative prices. An omitted price disables currency totals. Zero is a valid explicit price.
- Support inch, ft, cm and mm. One inch equals 25.4 mm, one foot equals 304.8 mm and one cm equals 10 mm. Use fixed-point lengths, for example integer micrometres, and integer paise. Document limits and precision. Avoid unsafe area arithmetic.
- Convert populated values when changing display units, or require an explicit confirmation to reinterpret the numbers. Never silently resize a job. Respect explicit offcut units. An omitted offcut unit or material inherits the project value. Explicitly unknown values require review.
- Exclude incompatible or incomplete stock with a reason and allow a valid job to proceed without it. A missing required measurement blocks planning. A confirmed excluded offcut must not permanently block the order.
- Proposed browser limit for CP2 is 200 requested parts and 100 physical offcuts. Check totals before expanding quantities. Show a clear message above the limit. Preserve the existing storage schema.

### Geometry and money

1. Run a deterministic rectangular packing heuristic with stable tie breaks. Consider both split directions and permitted orientations. Keep offcuts finite. Generate new boards on demand. A full-size piece may use a full sheet without an edge cut. Account for kerf at each actual split, once per cut. Never charge an outside margin by default.
2. Compare a new-stock-only run against a run with compatible stock. Retain the complete candidate that buys fewer new sheets. Prefer fewer consumed offcuts on ties, then stable IDs. If compatible stock alone enables a job, show the resulting spend with an unavailable comparison.
3. Independently validate every returned plan. Check part counts, dimensions, allowed rotations, bounds, non-overlap, cut spacing, source compatibility and inventory. A heuristic failure means no complete plan was found. Do not promise a global minimum.
4. New spend = purchased sheet count × sheet price. Estimated spend avoided = new-only spend minus chosen spend. Count existing offcuts at zero incremental cost. Exclude labour, tax, delivery and resale value. Suppress final spend and savings on incomplete or invalid plans.
5. Utilization = placed part area divided by the full area of all used boards, including used offcuts. Report remaining area separately. It includes kerf and potentially reusable remnants. Do not label all remaining area as discarded waste. Round only for display.

## 6. Acceptance and evidence

| Test | Pass condition |
| --- | --- |
| Three demo states | All six IDs accounted for, correct purchases and totals, no stale savings after correction |
| Unit equivalence | An inch order and its exact mm equivalent give identical physical layouts and totals |
| Boundary | On a 100 × 50 mm sheet, two 50 × 50 mm parts fit at zero kerf and need two sheets at 3 mm |
| Rotation | One 60 × 90 mm part on a 100 × 70 mm board fits only when rotation is enabled |
| Inventory | One 50 × 50 mm offcut can supply exactly one matching part. All-offcut jobs can purchase zero sheets |
| Failure | An oversized item, malformed row or exceeded limit produces a specific message with no misleading final savings |
| Reliability | Identical inputs yield identical placements. Reset clears plans. Manual planning makes no Sarvam calls |
| Presentation | At 360 px and desktop widths, the required controls and outputs remain reachable and readable |

Before submission, run lint, type checking, tests and a production build. Record actual pass counts, sample run time and browser coverage. Test with three workshop users if available. Ask each to identify the purchase count and explain the effect of the thickness correction without coaching. Document errors and unknowns. Avoid claiming realized savings from a sample.

## 7. Delivery plan

| Milestone | Target IST | Exit condition |
| --- | --- | --- |
| CP1 · Capture | 25 Dec | Existing implementation on main. Verify a live request separately |
| CP2 · Plan | 26 Dec | Deterministic engine, baseline costs, basic shared-scale SVG, automated fixtures and demo |
| CP3 · Review | 27 Dec | Interactive comparisons, correction history and mobile workflow |
| CP4 · Share | 28 Dec | Printable plan, optional spoken summary and tested language support |
| CP5 · Ship | 29 Dec | Public demo, README, video, feedback and final submission by an internal 8 PM target |

The official deadline is midnight at the start of 30 December IST. The leaderboard update and final submission are separate. Protect P0 features if time runs short.

## 8. Boundaries

Keep credentials server-side. Avoid storing audio or transcripts in logs or persistent storage. Clearly distinguish sample data from live responses. Preserve manual planning on network failure. Defer account systems, multi-job inventory, machine-control files, arbitrary shapes, automatic grain detection, supplier pricing and direct purchases. Never send a cutting layout directly to workshop machinery.
