# PlyPilot architecture

The landing page at `/` introduces the workflow and links to `/workspace`. Its illustrated walkthrough runs locally. The workspace route owns a single in-memory cutting list. Manual edits and model updates pass through the same strict Zod project schema. Reset clears the transcript, context, rows and warnings. Reload starts a new session.

## Request lifecycle

1. The browser obtains microphone permission or reads an uploaded clip. It stops recording at around 28 seconds, decodes the clip and downmixes to 16 kHz mono PCM WAV. Input files are limited to 5 MB. POST /api/transcribe checks multipart size, type, language, WAV header and the 30 second sample limit. The server passes the in-memory file to Saaras v4 and validates the transcript. The user can edit it before submitting.
2. POST /api/extract accepts JSON with text and optional previous project data. The server validates both. It sends the request to Sarvam 105B and Prism concurrently. POST /api/classify also exposes the same classification for independent clients.
3. Chat returns a JSON edit with zero-based row indexes. A new index must be the next position. Zod rejects unexpected fields, invalid units, nonpositive dimensions and fractional counts. The merge copies the previous project, applies the edit, and validates the whole result before the browser replaces its state. An unsuccessful request leaves the previous data available.
4. Prism selects complete, missing, ambiguous, correction or incompatible. A missing or ambiguous decision asks for clarification. Correction uses the previous rows as context. Incompatible prompts the user to check stock. A complete decision still passes through local checks. Missing values use null.
5. Material comparisons ignore case. An offcut with a different material or thickness is flagged. Omitted offcut material inherits the project material. An explicit unknown requires review. The planner checks size, rotation and cut spacing when placing each piece.

## Boundaries

The SDK client and API key stay in server modules. Timeouts and provider errors become short messages without upstream bodies. The app writes no audio or transcripts to disk. Sarvam processes submitted data. The initial preview scales individual pieces separately. The confirmed layout uses a common scale for the boards.

## Checkpoint 2 · Local planning

React stores the strict Checkpoint 1 measurements and sheet settings separately. Successful extraction, manual edits, reset and settings changes clear the current plan. Failed API requests retain the previous project. Confirming a job runs pure TypeScript in the browser. The local example and calculator need no network access.

### Input and arithmetic

The input module validates the project before expanding row quantities into stable row and copy IDs. Jobs support up to 200 pieces and 100 offcuts, with at most 40 rows per list. Lengths are rounded to integer micrometres. Maximum dimension and kerf are 100,000 in their input units. The conversion factors in micrometres are 25,400 per inch, 304,800 per foot, 10,000 per centimetre and 1,000 per millimetre. Shared units follow the job and explicit offcut units take precedence. The thickness and blade stay in mm.

An offcut without a material inherits the job material. An explicit unknown, a material or thickness mismatch and incomplete measurements each exclude that row with a reason. Sheet price is optional, capped at ₹1 billion and represented in integer paise. A blank price suppresses money totals. Zero means free.

### Candidate selection

Sort by longest edge or area, then test each guillotine split direction, optionally rotating pieces. Place each item into a fitting free rectangle. A split removes one blade width between the piece and the adjacent free rectangle. There is no outer margin. The offcut runs also try small pieces first. Emit a new board only when needed. Each physical offcut has its own finite set of remaining rectangles.

Compare four new-only runs with six stock-aware runs when stock exists. When rotation is allowed, try each run with both an unrotated and a rotated preference for placements that have equal scores. Rank by unplaced count, sheets purchased, fewer offcuts consumed, more pieces placed on those offcuts and board identifiers. Stable input order breaks remaining ties. The new-only layout remains eligible when reuse brings no advantage.

An AI edit that changes a dimension unit converts the existing dimensions before applying new values. An offcut with its own unit keeps that unit when the shared unit changes. Blade kerf and material thickness remain in millimetres.

`planProject(project, settings)` returns the chosen plan, baseline, skipped stock and savings. The UI holds draft and clarification state outside the project schema. Pending drafts and ambiguous orders invalidate the estimate until reviewed.

Each placement records up to two ordered cuts in micrometres. The verifier starts with one rectangle per board. For each placement it locates the remaining rectangle at that origin, splits across the recorded axis at the specified offset, deducts one full kerf and saves any far-side remainder. The retained rectangle must match the part exactly. A flush edge needs no cut. A positive gap narrower than the kerf is rejected.

The independent verifier matches IDs against the original inventory, confirms dimensions, permitted orientations and bounds and checks every pair on each board for kerf separation. BigInt area sums include full used board area. Remaining area includes blade loss. Utilization divides placed area by total opened area. Incomplete layouts show unplaced IDs and suppress final currency figures. A missing baseline disables the savings comparison.

The heuristic can miss feasible packings. Its free-space search and independent pair checks are bounded by the small browser inventory limits.


## Checkpoint 3 · Confirmed versions

The page keeps editable inputs separate from the last confirmed plan. A draft immediately hides financial results and disables export. Voice, text, table edits and sheet settings all reach the same confirmation function. A failed extraction leaves history intact. The optional local demo supplies a validated edit to the existing merge function. It sends no network requests.

`src/lib/history.ts` clones the input and options, runs the planner and freezes the resulting version. Entries share immutable snapshots. Each entry stores a sequential ID, time, source, description, before and after versions and available financial deltas. Confirming identical input is a no-op. The cursor supports undo and redo. A different confirmation after undo drops future entries. The oldest retained entry keeps a starting snapshot so 30 changes can be reversed. Cursor moves revalidate layouts. Explicit restoration records a new change. Reset clears the in-memory history.

`src/lib/comparison.ts` matches equal rows first and pairs remaining edits in order. It compares physical dimensions after unit conversion. It uses verified board placements for reuse, the planner's excluded stock for reasons and the actual sheet count and price for spend. Purchase change is current spend minus previous spend in paise. Each version measures savings against its own new-only baseline. An incomplete layout or missing price suppresses the cost delta. An incomplete baseline suppresses savings. Combined edits are listed together.

`PlanReview` supplies both layouts with a common physical width and zoom in compare mode. The current diagram shares row selection with the input table. The previous layout owns its selection. `replay` in `src/lib/planner/verify.ts` emits endpoints while validating the ordered rectangle splits. `CutReview` steps through those exact strokes. Coordinates are in integer micrometres until display conversion. No model computes geometry, money or explanations.

## Final release · Print and speech

`PrintPlan` renders the current confirmed version independently of comparison, zoom and replay controls. Print media rules show the purchase totals, assumptions, cut list, excluded stock and labelled board SVGs. Direct printing of a draft or partial plan shows a prompt to confirm a complete layout.

`/api/summary` accepts bounded purchase figures and a supported language. The server builds the text from a template and calls Bulbul v4 Flash. Drafts and incomplete layouts remove the readback control. Changing the confirmed version or speech language discards the previous player. Audio stays in the tab.

AI routes enforce byte limits before parsing payloads and weight local request limits by the maximum number of upstream calls. The public deployment adds Vercel Firewall rate limiting by IP on `/api/`. The app counter applies per running instance. The deployed API key is a sensitive server environment variable. See [Vercel rate limit behavior](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting).

## Conversation and audio lifecycle

The editor derives the next question from the current rows. A focused reply sends the previous project and a followUp flag. The server independently locates the missing field, passes its context to Prism and 105B, and validates a single value through the indexed patch merge. A general correction uses the original patch path. Ambiguous edits to existing rows retain the prior values for review. Switching projects remounts the editor and clears the conversation.

Unapplied text, recording and edits hide the estimate. Required gaps block optimization. Incomplete stock may be explicitly excluded. A confirmed layout with unplaced parts has no final readback. The planner counts excluded rows separately from unused compatible boards. The browser derives counts and paise amounts from its verified layout. The server validates bounded figures and builds the same fixed text. It does not independently recompute the layout or accept arbitrary speech text.

The [Sarvam speech endpoint](https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert) returns base64 WAV through the server SDK. English uses en-IN, Hindi and mixed speech use hi-IN with distinct personas. Stop aborts generation or pauses playback. Replay reuses the WAV. Unmounting cancels requests, pauses playback and revokes the object URL. Language changes, edits and version changes remount or remove the player.
