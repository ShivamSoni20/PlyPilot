<div align="center">

<img src="src/app/icon.svg" width="68" alt="PlyPilot logo">

# PlyPilot

**Speak your cut list in Hindi, Hinglish or English. See which plywood scraps fit and how many new sheets to buy.**

[![Live demo](https://img.shields.io/badge/Live_demo-Vercel-075637)](https://plypilot-five.vercel.app/)
![Track](https://img.shields.io/badge/Sarvam_AI_Hackathon_2026-Save_More_Money-c65c21)
![Stack](https://img.shields.io/badge/Next.js-TypeScript-234436)

[Open workspace](https://plypilot-five.vercel.app/workspace) · [Try the sample](#try-the-wardrobe-job) · [Architecture](#architecture) · [Local setup](#local-setup)

[![PlyPilot – Less waste. More woodwork. The sample reuses an offcut to save ₹2,400 on plywood.](docs/workspace.png)](https://plypilot-five.vercel.app/workspace)

</div>

## Try the wardrobe job

A carpenter needs four 45 × 22 inch panels and two 22 × 22 inch squares. Both squares fit on a leftover 48 × 24 inch board. But is it thick enough?

Open the [workspace](https://plypilot-five.vercel.app/workspace) and try these controls in order. The sample runs without microphone access or AI credits.

| Action | New sheets | Estimated purchase | What changed |
| --- | ---: | ---: | --- |
| **Open Sample Project** | 2 | ₹4,800 | Start with new stock only. |
| **Add 48 × 24 inch offcut** | 1 | ₹2,400 | Both squares move to the matching offcut. |
| **Apply 12 mm correction** | 2 | ₹4,800 | The offcut is too thin for the 18 mm job. |
| **Undo** | 1 | ₹2,400 | Restore the matching board and previous layout. |

The example uses 96 × 48 inch sheets at ₹2,400 each, a 3 mm blade cut and no rotation. Savings compare the estimated purchase with the same job using only new sheets. They exclude labour and the original cost of leftover stock.

## What PlyPilot does

| Workflow | What you can do |
| --- | --- |
| Capture measurements | Record speech, upload audio, type a request or edit rows manually. Review the transcript before extraction. |
| Check stock | Inspect missing sizes and see why a board with the wrong material or thickness was excluded. |
| Plan cuts | Set sheet size, price, blade width and rotation. Choose **Optimize layout** and inspect the labelled boards. |
| Review changes | Select a part to find its row, zoom in, replay cuts and compare confirmed versions. Undo, redo or restore a version from history. |
| Take the plan to the workshop | Generate a spoken purchase summary or use **Print / Save PDF** for an A4 cut list and board drawings. |

## Try a clarification without a key

1. Open **Open Sample Project** and choose **Try clarification demo**. The labelled transcript describes the wardrobe job and an old board with unknown thickness.
2. Choose **Use demo answer · 12 mm**. Both transcript and answer are local fixtures. Check the six pieces and the warning that the old board is too thin for 18 mm plywood.
3. Select **Confirm reviewed sizes and quantities**, then **Optimize layout**. The planner calculates two new sheets at ₹4,800. The written summary works offline.
4. With server credentials configured, choose **Read plan aloud**, **Stop** or **Replay**. Bulbul v4 Flash uses English, Hindi or a Hindi and English bilingual voice for Hinglish. Audio requires connectivity and credits. The visual plan remains usable on failure.

## Spoken requests

Choose **Start New Project** for an empty cut list, then select the speech language. The interface is in English. **Open Sample Project** loads the wardrobe example in a separate session. Switching projects clears the current list and history after confirmation.

> **Hindi** — मुझे 18 मिमी प्लाईवुड के 36 बाई 24 इंच के चार टुकड़े चाहिए।
>
> **Hinglish** — Bhai, 45 by 22 inch ke chaar pieces chahiye aur 22 by 22 inch ke do pieces. Sab 18 mm plywood mein chahiye. Mere paas 48 by 24 inch ka 18 mm purana plywood bhi pada hai.
>
> **Follow-up** — Arre purana wala 18 mm nahi, 12 mm ka hai.

For incomplete orders, answer the highlighted question with one value by voice or text. Choose **Update requirements** to apply it. You can also edit the row or explicitly exclude unfinished offcuts. **Clear request** removes an unapplied answer. Review changes before optimizing.

After the follow-up, check that only the offcut thickness changed. All six required pieces should remain. Confirm the revised layout to refresh the estimate.

## Architecture

~~~mermaid
flowchart TD
  A[Voice or upload] --> B[Saaras transcription]
  B --> C[Editable request]
  C --> D[105B extraction and Prism classification]
  D --> E[Zod validation and review]
  E --> F[Editable cut list and offcuts]
  G[Manual entry] --> F
  F --> H[Compatibility and placement checks]
  H --> I[Compare with new sheets only]
  I --> J[Confirmed plan and A4 export]
  I --> K[Optional Bulbul readback]
~~~

Next.js route handlers call the official Sarvam JavaScript SDK. The TypeScript planner runs in the browser, compares rectangular cutting orders and checks placements against board boundaries and blade width. React, Tailwind CSS and Lucide render the controls and SVG layouts.

## Sarvam AI stack

| Model | Role |
| --- | --- |
| `saaras:v4` | Transcribes speech, including code-mixed requests. |
| `sarvam-105b` | Extracts structured measurements and applies follow-up edits. |
| `sarvam-prism` | Classifies requests to guide clarification and review. |
| `bulbul:v4-flash` | Reads confirmed sheet counts, purchase estimates and savings aloud. |

## Local setup

Use Node.js 22.14 or later in the 22.x line and npm.

~~~sh
git clone https://github.com/ShivamSoni20/PlyPilot.git
cd PlyPilot
npm ci --legacy-peer-deps
npm run dev
~~~

Open [localhost:3000](http://localhost:3000). Manual planning works without credentials. For AI features, copy `.env.example` to `.env.local`, set `SARVAM_API_KEY` and restart the server. Keep the key on the server. Live calls require model access and may consume credits.

## Testing

~~~sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
~~~

Vitest uses isolated fixtures. For a live check, repeat the wardrobe job with speech and compare the extracted sizes, corrected stock and totals with the example above. See the [full test plan](docs/FINAL-TEST-PLAN.md) and [verification notes](docs/RELEASE-VERIFICATION.md).

## Privacy and workshop limits

- Microphone capture requires permission and HTTPS or localhost. Uploads must be browser-decodable, up to 5 MB and 30 seconds. Submitted audio, extraction requests and readback text are processed through the server and Sarvam.
- History holds up to 30 confirmed versions in the current tab. Reset or reload clears them. Save a PDF before leaving.
- Each job supports one material and thickness, 40 rows per table, 200 parts and 100 physical offcuts. Leave the price blank for a layout without costs.
- The planner may miss a better arrangement. Check stock condition, grain direction, edge trim and dimensions before cutting.

Built by [Shivam Soni](https://github.com/ShivamSoni20) for the **Sarvam AI Year-End Hackathon 2026** · Save More Money

[Product requirements](docs/PRD.md) · [Architecture notes](ARCHITECTURE.md) · [Changelog](CHANGELOG.md)
