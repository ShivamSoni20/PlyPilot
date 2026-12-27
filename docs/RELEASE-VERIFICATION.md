# Production verification

[Live site](https://plypilot-five.vercel.app/) · Chrome on Windows · 27 December 2026

The README and print fix shipped in `1f705c7` on [Vercel](https://vercel.com/shivamsoni212s-projects/plypilot/4j9xrTwea3hQFhMJiJc5NxHxX9hG). Testing spanned the previous deployment and this update. The application change was limited to print CSS. The new production build passed compilation and TypeScript checks. All 86 local Vitest tests passed across seven files.

## Live results

| Area | Observations |
| --- | --- |
| Navigation | Landing demo, FAQ, mobile menu, Escape, workspace and return home worked. No page overflow at 360, 390, 768 and 1440 px in the sample flow. |
| Manual entry | Created a blank job, edited and deleted rows, changed project and sheet units across inch, mm, cm and ft, and distinguished blank prices from zero. |
| Planning | A 3 mm kerf increased the two-square test from one sheet to two. Rotation allowed a 60 × 90 mm part on 100 × 70 mm stock. An all-offcut job needed zero new sheets. |
| Demo and history | The estimate moved from ₹4,800 to ₹2,400 and back to ₹4,800. Comparison, undo, redo, restore, draft discard, keyboard selection, zoom and cut stepping worked. |
| PDF | Fixed a hidden heading. After deployment, Chrome generated the two-board PDF with the title and stock exclusion visible in print mode. Draft export was disabled. |
| Voice | Synthetic clips in English, Hindi and Hinglish produced the expected six parts after retry. A spoken correction retained all parts and changed the offcut to 12 mm. Simulated Chrome microphone capture returned a transcript. Denied permission and malformed or oversized uploads displayed errors. |
| Readback | Bulbul returned WAV data for all three modes. Browser playback succeeded on retry after one timeout. |
| Limits | Repeated live requests triggered HTTP 429. Subsequent requests succeeded after the limit cleared. |

## Missing-width regression

Hindi extraction returned HTTP 502 once and passed on retry. The following request failed twice with HTTP 502 from `/api/extract`, although `/api/classify` returned `missing`.

> I need four pieces of 18 mm plywood, 45 inches long. The width is unknown.

After [deployment of 71c4cf4](https://vercel.com/shivamsoni212s-projects/plypilot/B4bVDadmqfYCQEBJB8QSJNFKNwHs), both the API and browser returned a blank width and requested clarification. “The width is 22 inches” preserved four 45-inch parts in 18 mm plywood and produced a one-sheet estimate of ₹2,400. The responsive browser suite passed again at all four widths. Lint, type checking, all 89 tests and the Vercel build passed. A separate complete English voice order also encountered an intermittent 502 during retesting.

## Final retest

After the unit correction in 8ca6528, lint, TypeScript and all 90 tests passed. English, Hindi and Hinglish synthetic recordings produced six parts in inches. The spoken correction changed only the offcut thickness and all three readbacks returned WAV data.

The [production build of c30d630](https://vercel.com/shivamsoni212s-projects/plypilot/Fr5wJc5zNxJAKWyoAYqW1zPRUHG6) passed the missing-width API and browser checks, follow-up correction, four viewport checks and PDF generation. The ICO, SVG and Apple touch icon all returned HTTP 200.

## Remaining checks

Physical phones, a real workshop microphone, Safari, printed page legibility and the first-time participant session remain unverified. The [test plan](FINAL-TEST-PLAN.md) includes additional edge cases covered by fixtures or awaiting manual review.
