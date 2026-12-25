# PlyPilot

**Voice-first plywood measurement capture for Indian workshops**

Shivam Soni · Sarvam AI Year-End Hackathon 2026 · Save More Money

A carpenter may describe several sizes in Hinglish, count pieces in Hindi and remember an old sheet halfway through the conversation. A single thickness correction can make that sheet unsuitable. PlyPilot turns the conversation into a cutting list and flags those conflicts before anyone starts cutting.

## Checkpoint 1

Record a short request, upload audio or type it. Choose Hinglish, Hindi or English for speech. Review the transcript and extract the measurements. Edit the tables directly or submit another instruction against the current list. The preview shows individual rectangles. Reset clears the current session.

| Server integration | Role |
| --- | --- |
| Saaras v4 | Transcription and code-mixed speech |
| Sarvam 105B | JSON measurement extraction and row corrections |
| Sarvam Prism Decisions | Request classification and clarification prompts |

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

The list lives in the current tab. Each table supports 40 rows. Dimensions use one shared unit unless an offcut specifies its own. Changing the unit selector relabels values. Material compatibility checks thickness and material only. Confirm that a piece physically fits before cutting.

Future work includes sheet layout, blade allowance, offcut allocation, material costing and printable plans. This checkpoint has no optimizer, savings estimates, database or account system. The server routes use a shared API key and are intended for local hackathon use.

[Official documentation](https://docs.sarvam.ai/) · [Speech](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview) · [Chat](https://docs.sarvam.ai/api/token-factory/chat-completions) · [Decisions](https://docs.sarvam.ai/api/token-factory/decisions-api)
