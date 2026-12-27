# PlyPilot final build plan

**Starting point** · `main` at `7c492b7`

**Track** · Save More Money

**Release goal** · A first-time workshop user can enter a plywood job, check the measurements, see what to buy, understand why an offcut qualifies and share a plan.

## What is already built

- The landing page at `/` opens the planner at `/workspace`.
- The workspace supports manual entry, microphone and file input, editable transcripts, structured extraction and corrections. Saaras, Sarvam chat and Prism have server integrations. The Checkpoint 3 voice tests used fixtures.
- The planner checks stock compatibility, accounts for blade kerf and independently verifies placements. It compares the chosen layout with the new-sheet-only baseline.
- The workspace supports before-and-after comparisons, history, undo, redo, piece selection, cut sequence replay and browser print.

## Build order

| Order | Work | Done when |
| --- | --- | --- |
| 1 · P0 | Run the Stranger Test from the landing page. Observe one first-time user, record with permission and capture the first point of friction. | The participant's outcome, level of help, obstacle and recording link are documented. Any proposed change comes from an actual observation. |
| 2 · P0 | Fix the observed blocker. Keep the route from landing page to workspace, sample or blank job, confirmed layout and purchase summary easy to follow. | A second first-time user, if available, can retry the same task. Record whether the fix helped. |
| 3 · P0 | Verify the live Sarvam workflow in Hindi, Hinglish and English. Test microphone and upload, edit the transcript and make the 18 mm to 12 mm correction. Handle missing credentials, provider failures and denied microphone access. | The correction keeps all six required parts, changes only the intended stock field and shows the verified cost impact. Manual entry still completes the job when AI is unavailable. |
| 4 · P0 | Make the existing print/PDF path submission-ready. Print the confirmed purchase summary, input settings, cut list, exclusion reasons and labelled boards. | The saved PDF is readable at A4 size, with complete board drawings and clear assumptions. Draft and incomplete plans cannot export a confirmed estimate. |
| 5 · P0 | Deploy the release candidate over HTTPS with server-only secrets and bounded public AI usage. Smoke-test the public landing page, workspace, sample and live AI routes. | Someone outside the developer's machine can open the site without signing in, run the sample and complete a manual job. Voice works on a supported device, and service errors leave a usable manual path. |
| 6 · P1 | Add Bulbul readback of confirmed sheet count, estimated cost and savings. Expand labels for Hindi and Hinglish where the translations can be verified. | Readback uses the planner's confirmed values, updates after a correction and has a text equivalent. Localized labels preserve units and financial meaning. Keep any unverified language or readback mode out of the release. |
| 7 · P0 | Run the release test plan. Fix blocking failures, update the README and record the final demo from the deployed version. | The test report, public demo URL, GitHub commit and viewable recording all refer to the same release candidate. The submission distinguishes tested behavior from remaining limits. |

Prioritize steps 1–5 and 7. Step 6 can ship if it passes its own checks without delaying the core flow. For any Sarvam API changes, read the current official model and endpoint documentation before implementation.

## Checkpoint 3 evidence

Give the participant the landing page and a workshop goal. For example, “Find out how many new sheets you need for this wardrobe job. Check what happens if your leftover plywood is thinner than expected.” Provide the job measurements if they work from a blank project. Let them decide how to use the page.

Ask permission before recording. Capture the screen or hands if they prefer. Record their relationship or role without a name, whether they needed help, where they paused or got stuck, and one change the observation supports. Test the recording link in a private browser window.

**One-line project description** · PlyPilot turns spoken or typed plywood measurements into verified cutting layouts and purchase estimates that show when compatible offcuts can reduce new-sheet costs.

Use the registered email, **PlyPilot**, and **Save More Money** on the form. Fill in the participant answers after the session. The invitation lists the deadline as **Dec 27 at 11:59 PM IST**. [Stranger Test submission form](https://tally.so/r/X5qPvY)

## Release boundaries

Keep the release to one material and thickness per job, rectangular parts and stock, and in-memory history. Preserve the editable assumptions and workshop verification note. Keep accounts, cloud project storage, supplier pricing and automated machine instructions out of this release.

Use the [final test plan](FINAL-TEST-PLAN.md) at each exit gate.
