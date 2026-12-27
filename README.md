# PlyPilot

**Voice and manual plywood purchase planning for Indian workshops**

Shivam Soni · Sarvam AI Year-End Hackathon 2026 · Save More Money

PlyPilot helps carpenters and furniture workshops turn typed or spoken measurements into a cutting plan and purchase estimate. It supports Hindi, Hinglish and English, checks whether leftover plywood matches the job, and shows how a thickness correction changes the plan.

**Published URL** · [Open PlyPilot on Vercel](https://plypilot-5ffqiq9sn-shivamsoni212s-projects.vercel.app) · This deployment currently requires Vercel SSO; public access is pending.

## Final release

Use **Print / Save PDF** to export the confirmed purchase estimate, cut list, excluded stock and labelled boards as an A4 plan. Open **Spoken purchase summary** to generate a Bulbul readback in the selected speech language. The displayed text remains available alongside the audio.

The [build plan](docs/FINAL-BUILD-PLAN.md), [test plan](docs/FINAL-TEST-PLAN.md) and [release verification](docs/RELEASE-VERIFICATION.md) track deployment and the first-time workshop test.

## Checkpoint 3 · Review a correction

Choose **Load local example**, **Add 48 × 24 inch offcut**, then **Apply 12 mm correction**. All six parts still fit, but the thinner stock no longer meets the 18 mm requirement. **Compare plans** shows which two squares moved to a new sheet and why the estimate rose by ₹2,400. **Undo** restores the one-sheet order.

Editing a measurement, request or sheet setting hides the old estimate. Use **Optimize layout** to confirm the draft, or **Discard draft** to return to the last plan. **History** keeps the latest 30 confirmed changes in this tab. Reset or reload clears them.

Select a piece to find its cut-list row. Choose **Show cutting sequence** to check the recorded cuts and blade allowance. See the [Checkpoint 3 demo and verification notes](docs/CHECKPOINT-3.md).

## Checkpoint 2 · Plan a purchase

Run `npm ci --legacy-peer-deps` and `npm run dev`. Open [PlyPilot](http://localhost:3000) and choose **Open workspace**. You can also go straight to [the workspace](http://localhost:3000/workspace). The local planner works without an API key. Voice and AI extraction use the server key described below.

1. The workspace opens with a labelled wardrobe sample and a calculated layout. Choose **Reset project** to start an empty cut list, or **Load local example** to try the example without an offcut.
2. Check the sheet size, blade kerf and price. Allow rotation only if grain direction permits. Click **Optimize layout**.
3. For the example without an offcut, add the 48 × 24 inch offcut and plan again. Compare the new sheet count with the new-only estimate. Edit the offcut thickness to 12 mm and recalculate.

| Example stock | Sheets to buy | Spend | Estimated spend avoided |
| --- | ---: | ---: | ---: |
| No offcut | 2 | ₹4,800 | ₹0 |
| One matching 18 mm offcut | 1 | ₹2,400 | ₹2,400 |
| Same offcut at 12 mm | 2 | ₹4,800 | ₹0 |

The example needs four 45 × 22 and two 22 × 22 inch panels in 18 mm plywood. With 96 × 48 inch sheets at ₹2,400 each, 3 mm kerf and rotation off, the matching offcut takes both squares. That reduces the purchase from two sheets to one and saves ₹2,400. The planner compares several rectangular cutting orders and checks each cut. A perfect edge fit needs no cut. Any trim requires room for a full blade width. This estimate may miss a better layout.

Apply or clear a draft before planning. If a request is ambiguous, check the rows and confirm the sizes and quantities. You can leave price blank for a layout without costs.

Each P label identifies a piece row and copy. S labels identify new sheets and O labels identify offcut rows and copies. Click a piece or row to highlight all its copies. Zoom the board diagrams in the cutting layout. **Export plan** opens the browser print dialog, including its Save as PDF option. Any measurement or sheet setting change hides the estimate until confirmation. See [product requirements](docs/PRD.md) and [checkpoint evidence](docs/CHECKPOINT-2.md).

## Checkpoint 1 · Capture

Record a short request, upload audio or type it. Choose Hinglish, Hindi or English for speech. Review the transcript and extract the measurements. Edit the tables directly or submit another instruction against the current list. The preview shows individual rectangles. Reset clears the current session.

| Server integration | Role |
| --- | --- |
| Saaras v4 | Transcription and code-mixed speech |
| Sarvam 105B | JSON measurement extraction and row corrections |
| Sarvam Prism Decisions | Request classification and clarification prompts |
| Bulbul v4 Flash | Spoken purchase summaries in English, Hindi and Hinglish |

The Next.js App Router runs the official sarvamai JavaScript SDK on the server. Zod validates requests, extracted measurements and decisions. TypeScript rules check material and thickness. React, Tailwind CSS and Lucide render the workspace. See [architecture](ARCHITECTURE.md) for the request lifecycle and [release notes](CHANGELOG.md) for scope.

## Run locally

Use Node.js 22.14 or later in the Node 22 line and npm. From a fresh checkout run

~~~sh
npm ci --legacy-peer-deps
cp .env.example .env.local
~~~

In Windows PowerShell use Copy-Item .env.example .env.local for the second command. Set SARVAM_API_KEY in .env.local or the server environment. Next.js also loads an existing .env. Restart the server after editing credentials. Keep the key private. Manual editing works offline. Speech and extraction require an active Sarvam account with model access and credits.

~~~sh
npm run dev
~~~

Open http://localhost:3000 and allow microphone access. Remote microphone capture requires HTTPS. Audio files must be decodable by your browser, up to 5 MB and 30 seconds. The browser converts audio to WAV. Review speech recognition before extraction. Submitted speech and text go to Sarvam and can consume credits.

## Try a request

**Hindi** — मुझे 18 मिमी प्लाईवुड के 36 बाई 24 इंच के चार टुकड़े चाहिए।

**Hinglish** — Bhai, 45 by 22 inch ke chaar pieces chahiye aur 22 by 22 inch ke do pieces. Sab 18 mm plywood mein chahiye. Mere paas 48 by 24 inch ka 18 mm purana plywood bhi pada hai.

**Follow-up** — Arre purana wala 18 mm nahi, 12 mm ka hai.

Check that only the existing board changes and its thickness warning appears. Confirm extracted values before using them. The models can misinterpret units and references.

## Quality checks

~~~sh
npm run lint
npm run typecheck
npm run test
npm run build
npm start
~~~

Vitest runs isolated fixtures without a key. For live checks use the examples above and upload a short speech clip. Compare the editable transcript, rows, units and warnings with the source request.

## Limits and next checkpoints

The current tab holds one material and thickness, up to 40 rows per table, 200 pieces and 100 physical offcuts. Display unit changes convert sizes. Settings and layouts stay in the browser. A deterministic heuristic estimates purchases and may miss a better arrangement. Review stock and grain, verify dimensions and account for edge trim before cutting.

The workspace interface is in English. Speech input and purchase readback support English, Hindi and Hinglish. Workshop feedback requires a first-time participant.

[Official documentation](https://docs.sarvam.ai/) · [Speech](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview) · [Chat](https://docs.sarvam.ai/api/token-factory/chat-completions) · [Decisions](https://docs.sarvam.ai/api/token-factory/decisions-api)
