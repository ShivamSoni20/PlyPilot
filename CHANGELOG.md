# Changelog

## Voice clarification and plan readback

- Ask focused questions in English, Hindi or Hinglish and isolate replies to the requested measurement.
- Review corrections before planning and try the labelled offline offcut demo.
- Read verified totals, reused stock, exclusions and cutting reminders aloud with Stop and Replay.

## Final release

- Print confirmed A4 purchase plans with cut lists, exclusions and labelled boards.
- Generate Bulbul readbacks of verified purchase figures in English, Hindi and Hinglish.
- Limit AI request sizes and rates. Surface recording and extraction errors beside the request controls.

## 0.1.0 · Checkpoint 1

- Added English, Hindi and Hinglish voice capture, audio uploads and editable transcripts.
- Connected Sarvam speech, chat and Decisions through server routes.
- Added editable requirements, offcut checks, clarification prompts and individual piece drawings.
- Added local validation and failure handling tests.

## Checkpoint 2

- Recorded and replayed guillotine cuts, including exact fits and minimum trim widths.
- Cleared stale estimates for pending drafts and added confirmation for ambiguous orders.
- Added seeded tests for 80 jobs, damaged cut records and a case where offcut reuse costs an extra sheet.
- Added local sheet planning, optional rotation, blade allowance, offcut reuse and a new-only cost comparison.
- Added common-scale SVG drawings, row selection, print estimates and three local example states.
- Converted display units physically and invalidated layouts after edits.
- Added speech timeout recovery, blank transcript handling and regression tests.

## Checkpoint 3

- Compare confirmed plans and inspect the changes in purchase cost, savings, sheet count, reuse, placement and utilization.
- Group edits into up to 30 in-memory changes with undo, redo, restore and draft discard.
- Link keyboard and touch selection across diagrams and cut rows. Review verified guillotine strokes with kerf and board coordinates.
- Run the local wardrobe demonstration, correct the offcut thickness and undo the purchase increase. See [Checkpoint 3](docs/CHECKPOINT-3.md).
- Add the landing page at the root URL with a mobile menu, sample walkthrough and links to the live cutting workspace.
