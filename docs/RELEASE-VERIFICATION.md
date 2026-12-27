# PlyPilot release verification

**Release commit** · `4f7294cec1f415314d3588f6a4c61c9336fc4a7e`

**Date** · 2026-12-27

**Production deployment** · Publicly accessible at https://plypilot-five.vercel.app.

## Quality gates

| Check | Result | Evidence |
| --- | --- | --- |
| ESLint | Pass | `npm run lint` completed without diagnostics. |
| TypeScript | Pass | `npm run typecheck` completed without diagnostics. |
| Vitest | Pass | 86 tests across 7 files. |
| Local production build | Pass | `npm run build` generated the App Router routes. |
| Vercel production build | Pass | Deployment `dpl_DB9PjKnYHiEtiEA7taZLqFh46yiz` reached `READY`. |
| GitHub push | Pass | `origin/main` matched the release commit at push verification. |

## Feature evidence

- Live Sarvam checks in English, Hindi and Hinglish extracted the same six required pieces. A spoken correction changed the existing offcut from 18 mm to 12 mm while preserving the required pieces. Bulbul generated playable readback audio for each tested language.
- Browser checks on the local workspace confirmed reset to a blank project, loading the local example, zero browser console errors, and no horizontal page overflow at 360, 390, 768 and 1440 CSS pixels.
- The printable A4 plan and deployed browser flow still need a full review in a browser session that can reach the production app.
- The Stranger Test has not been run. Shivam will recruit a first-time PlyPilot user after development and obtain consent before any recording.

## Deployment correction

The original project had no framework preset. Setting the framework to Next.js and redeploying commit 5c5a703 resolved the 404. Anonymous browser checks confirmed that the landing page and /workspace open at https://plypilot-five.vercel.app with no console errors. Existing SSO settings were preserved. Full production AI and PDF verification remain pending.
