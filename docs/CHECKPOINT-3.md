# Checkpoint 3 · Interactive review and correction

A carpenter may remember the thickness of a leftover panel only after seeing a promising layout. PlyPilot keeps the confirmed order, checks the new thickness and shows how the purchase changes.

## Try the local order

Run `npm run dev` after the [local setup](../README.md). Choose **Open workspace** or visit `/workspace` directly. The workspace shows a sample with matching stock. Select **Load local example** to start the recording with an empty stock list. The job requires four 45 × 22 inch panels and two 22 × 22 inch squares in 18 mm plywood. New sheets measure 96 × 48 inches and cost ₹2,400 each. Kerf is 3 mm and rotation is off.

| Action | New sheets | Offcuts used | Purchase | Savings vs new only | Placed |
| --- | ---: | ---: | ---: | ---: | ---: |
| Load local example | 2 | 0 | ₹4,800 | ₹0 | 6/6 |
| Add 48 × 24 inch offcut | 1 | 1 | ₹2,400 | ₹2,400 | 6/6 |
| Apply 12 mm correction | 2 | 0 | ₹4,800 | ₹0 | 6/6 |
| Undo | 1 | 1 | ₹2,400 | ₹2,400 | 6/6 |

The local correction applies an indexed thickness edit through the existing response validator and merger. The planner calculates each row. To try the live route separately, undo the correction, record or type the same request, apply it, review the extracted rows and select **Optimize layout**. Saaras v4 handles audio. Sarvam 105B extracts edits and Prism classifies intent. The server reads the API key. Comparison, history, demo actions and replay run locally.

## Review a change

1. Edit a piece, stock row or setting. A draft hides the estimate. Discarding it returns to the confirmed order. Redo and version restore are disabled while editing.
2. Confirm with **Optimize layout**. Check **Previous plan** or **Compare plans**. Compare uses shared scale and zoom, with stacked plans on narrow screens. The table includes sheets, offcuts, purchase cost, savings, utilization and placed pieces.
3. Read the confirmed edits and exclusion reasons. The purchase delta compares the two estimates. Each savings figure compares one layout against purchasing all stock new for that version. Missing prices, unplaced parts and unavailable baselines suppress the affected amounts.
4. Open **History** to review source, time, edits and financial impact. Undo and redo rerun the planner. Restoring a version makes a new confirmation. A new edit after undo replaces the redo branch. The tab retains 30 changes. Reset clears the project and history.
5. Select a piece with a pointer or keyboard to see its board, size, rotation and cut row. Select a row to find all copies. Use **Show cutting sequence** to review board-relative strokes in order. The highlighted line marks the current stroke. Dashed lines show earlier strokes on that board. Verify the blade, stock, orientation and order in the workshop.

## 30-second recording

| Time | Screen | Voiceover |
| --- | --- | --- |
| 0–6 s | Load the example | Six wardrobe panels need two new sheets. The estimate is forty-eight hundred rupees. |
| 6–13 s | Add the offcut and select one square | This leftover panel takes both squares. I can buy one sheet and save twenty-four hundred rupees. |
| 13–22 s | Apply the sample correction and compare | Arre purana wala 18 mm nahi, 12 mm ka hai. The order needs eighteen millimetres, so that offcut drops out. |
| 22–30 s | Show the increase and undo | All six pieces are still here. The extra sheet costs twenty-four hundred rupees. Undo brings back the earlier layout. |

## Verification

The Checkpoint 2 baseline passed 54 tests. Checkpoint 3 passed 74 tests in six Vitest files. Run `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build`. The tests cover planner geometry, corrupt strokes, correction fixtures, immutable versions, branching, restoration, unit conversion, exclusions and suppressed financial results.

Browser checks used Playwright at 360, 390, 768 and 1440 CSS pixels. The landing walkthrough, FAQ, mobile menu and workspace links were verified at their supported widths. Both routes passed without browser errors or page-level overflow. They covered the three demo states, manual thickness edits, partial plans, comparison, undo and redo, and page width. Desktop checks also exercised keyboard selection, zoom, cut navigation, history restoration and reset. Voice correction tests used fixtures with the real merge logic. Live service availability and microphone quality require a separate device check.

## Limits and next checkpoint

History lasts until page reload or reset. Rows have no permanent identifiers, so simultaneous edits to duplicate rows can make row matching ambiguous. Layouts are heuristic estimates. The sequence replays guillotine cuts for visual review. The workshop operator decides how to cut.

## Follow-up demo and verification

See the [offline clarification walkthrough](../README.md#try-a-clarification-without-a-key). Set SARVAM_API_KEY only in the server environment or .env.local and restart Next.js for live requests. The English interface offers English, Hindi and Hinglish questions and summaries. Answers address one missing field at a time.

Local Chrome checks at 360, 390, 768 and 1440 px covered the demo, confirmation, draft invalidation, simulated extraction and audio errors, and reset. An uploaded synthetic correction went through live Saaras, 105B and Prism, preserving all six pieces. Bulbul returned WAV audio in all three modes. Chrome exercised Stop and Replay. A typed missing-width request and a 22-inch answer produced one sheet at ₹2,400. These checks do not assess pronunciation, a physical phone or workshop noise.
