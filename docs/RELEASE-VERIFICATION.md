# PlyPilot release verification

**Release commit** · `4f7294cec1f415314d3588f6a4c61c9336fc4a7e`

**Date** · 2026-12-27

**Production deployment** · Ready on Vercel; anonymous access is currently blocked by project SSO.

## Quality gates

| Check | Result | Evidence |
| --- | --- | --- |
| ESLint | Pass | `npm run lint` completed without diagnostics. |
| TypeScript | Pass | `npm run typecheck` completed without diagnostics. |
| Vitest | Pass | 86 tests across 7 files. |
| Local production build | Pass | `npm run build` generated the App Router routes. |
| Vercel production build | Pass | Deployment `dpl_4fE4qYrD5H9HT68KJmMvdF7kmLDf` reached `READY`. |
| GitHub push | Pass | `origin/main` matched the release commit at push verification. |

## Feature evidence

- Live Sarvam checks in English, Hindi and Hinglish extracted the same six required pieces. A spoken correction changed the existing offcut from 18 mm to 12 mm while preserving the required pieces. Bulbul generated playable readback audio for each tested language.
- Browser checks on the local workspace confirmed reset to a blank project, loading the local example, zero browser console errors, and no horizontal page overflow at 360, 390, 768 and 1440 CSS pixels.
- The printable A4 plan and deployed browser flow still need a full review in a browser session that can reach the production app.
- The Stranger Test has not been run. Shivam will recruit a first-time PlyPilot user after development and obtain consent before any recording.

## Public access blocker

Vercel reports project SSO protection with scope `all_except_custom_domains`. The generated production deployment redirects anonymous browsers to Vercel login. The `plypilot-five.vercel.app` alias returned 404 in the initial browser check. T14 is therefore **Blocked** until the project owner explicitly approves a change to project-wide SSO protection or configures an appropriate public custom domain.

No production AI route was claimed as publicly smoke-tested. Keep this distinction when sharing the deployment URL.
