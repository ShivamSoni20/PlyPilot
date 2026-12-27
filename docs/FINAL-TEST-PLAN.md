# PlyPilot final test plan

Record the tested commit, URL, device, browser and date. Mark each check **Pass**, **Fail**, **Blocked** or **Pending**. Start with the Checkpoint 3 baseline of 74 Vitest tests across six files. Record the actual count for the release candidate.

## Test setup

- Test a fresh local checkout and the deployed HTTPS build. Use separate sessions for a fresh landing visit, a blank project and a sample job.
- Run `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build`. Start the production build with `npm start` for the browser smoke test.
- Test at 360, 390, 768 and 1440 px. Use keyboard-only navigation on desktop and a real phone for touch and microphone. Include mobile Safari and Android Chrome when available.
- Use short, consented, non-sensitive recordings for live Sarvam checks. Record the language, endpoint outcome and whether the transcript and extracted measurements were accurate. Keep credentials and recordings out of test logs.

## Feature checks

| ID | Feature and action | Expected result | Method |
| --- | --- | --- | --- |
| T01 | From the landing page, use the desktop and mobile menus, FAQ and demo controls. Open the workspace and return home. | Links reach the intended destinations. Demo controls work, Escape closes the dialog and keyboard focus is usable. No page overflow or browser errors. | Browser |
| T02 | Reset, add and remove required pieces and offcuts, and edit material, thickness, dimensions, quantities and settings. Try blank, zero, negative and fractional values where relevant. | Valid edits persist in the current tab. Required invalid values block planning with a clear message. A missing offcut field only excludes that stock. Reset clears the old plan and history. | Browser and unit |
| T03 | Change project, offcut and sheet display units between inch, ft, cm and mm. Replan. | Physical sizes and estimates stay equivalent. Offcuts with explicit units retain their dimensions. Thickness and kerf remain in mm. | Unit and browser |
| T04 | Record the same short job in Hindi, Hinglish and English. Upload a supported recording, then try a malformed or oversized file. Deny microphone permission and retry. | Successful clips produce editable transcripts. Rejected input and permission errors give actionable feedback. Typing and manual planning remain available. | Live Sarvam and browser |
| T05 | Extract a full list, a request missing a dimension and an ambiguous correction. Then submit “Arre purana wala 18 mm nahi, 12 mm ka hai.” | Complete data fills the right rows. Missing information remains unset and ambiguity prompts review. The correction changes only the intended offcut and preserves all six pieces. | Live Sarvam and fixtures |
| T06 | Exercise provider authentication, quota, rate-limit, timeout and malformed-response cases with controlled fixtures. Check request validation. | Errors are clear, credentials stay server-side and the last confirmed version remains recoverable. No false confirmed costs appear. | Automated integration and browser |
| T07 | Plan two 50 × 50 mm pieces on 100 × 50 mm sheets at 0 mm and 3 mm kerf. Try a 60 × 90 mm part on a 100 × 70 mm sheet with rotation off and on. | Kerf changes the first result from one to two sheets. Rotation determines whether the second part fits. Placements obey bounds and spacing. | Unit and browser |
| T08 | Try matching stock, wrong material, wrong thickness, incomplete stock and a single offcut requested by multiple pieces. Try all-offcut and oversized jobs. | Reasons identify each exclusion. Inventory never exceeds supply. All-offcut jobs can buy zero sheets. Incomplete layouts identify unplaced parts and suppress confirmed money. | Unit and browser |
| T09 | Run the four sample states below. Blank out the price, then enter an explicit zero. Try a complete stock-assisted layout with no complete new-only baseline. | Actual planner outputs match the table. An omitted price differs from zero. An unavailable new-only baseline suppresses savings. | Unit and browser |
| T10 | Edit a requirement and sheet setting after confirmation. Compare versions, discard a draft, undo, redo, restore and branch after undo. | Old totals hide during drafts. Comparisons show actual edits, exclusions and before-and-after values. Restored versions revalidate. A new confirmed edit after undo clears redo. Reset clears history. | Unit and browser |
| T11 | Select a piece and its source row by pointer and keyboard. Zoom both plans and replay cuts across boards. Try corrupt cut records in fixtures. | All matching copies highlight, board provenance is clear and comparisons stay at a common scale. Replay follows verified coordinates and kerf. Corrupt records are rejected. | Unit and browser |
| T12 | Save a confirmed plan as an A4 PDF. Check a multi-board plan, an excluded offcut and an incomplete draft. | The PDF includes board labels, units, settings and assumptions. No clipped geometry or understated exclusions. Drafts and partial layouts cannot export a confirmed estimate. | Manual PDF review |
| T13 | If Bulbul ships, read a confirmed plan, correct the stock and read back again. Check each shipped language mode. | Spoken figures match the current plan. Text remains available if audio fails. Drafts never play stale amounts, and labels preserve units. | Live Sarvam and device |
| T14 | Open the production URL from a separate device or private session. Run a sample, a manual job and a live speech request. Check the console, network responses and built client for leaked credentials. | Landing and workspace load over HTTPS. Manual estimates work independently of AI. No credentials, hydration errors or broken public routes. | Deployment smoke |

## Demo oracle

Use 18 mm plywood, four 45 × 22 inch panels, two 22 × 22 inch panels, 96 × 48 inch sheets at ₹2,400 each, 3 mm kerf and rotation disabled.

| State | New sheets | Offcuts used | Estimated purchase | Savings vs new-only | Pieces placed |
| --- | ---: | ---: | ---: | ---: | ---: |
| No offcut | 2 | 0 | ₹4,800 | ₹0 | 6/6 |
| Add one 48 × 24 inch, 18 mm offcut | 1 | 1 | ₹2,400 | ₹2,400 | 6/6 |
| Correct that offcut to 12 mm | 2 | 0 | ₹4,800 | ₹0 | 6/6 |
| Undo the correction | 1 | 1 | ₹2,400 | ₹2,400 | 6/6 |

## Stranger Test protocol

1. Pick someone who has never seen PlyPilot. Ask before recording and let them choose screen-only or hands-only recording.
2. Start on the landing page and give the participant the job goal from the [build plan](FINAL-BUILD-PLAN.md). Avoid naming controls or demonstrating steps.
3. Observe whether they find the workspace, identify the purchase count and understand why the thinner offcut changes it. Note the first blocker and any help you gave. Mark the outcome **Yes**, **With a little help** or **Not yet**.
4. Log the observed issue, one fix or planned fix and the result of a retry if available. Check that the recording link opens without signing in.

## Ship decision

Block release for incorrect geometry or amounts, lost corrections, misleading stale results, an unusable mobile workflow, exposed credentials or an inaccessible public demo. Record remaining lower-priority issues with their impact. A local demo pass does not count as a live Sarvam pass or as evidence that a first-time user succeeded.
