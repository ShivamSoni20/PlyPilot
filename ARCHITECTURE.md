# PlyPilot architecture

The App Router page owns a single in-memory cutting list. Manual edits and model updates pass through the same strict Zod project schema. Reset clears the transcript, context, rows and warnings. Reload starts a new session.

## Request lifecycle

1. The browser obtains microphone permission or reads an uploaded clip. It stops recording at around 28 seconds, decodes the clip and downmixes to 16 kHz mono PCM WAV. Input files are limited to 5 MB. POST /api/transcribe checks multipart size, type, language, WAV header and the 30 second sample limit. The server passes the in-memory file to Saaras v4 and validates the transcript. The user can edit it before submitting.
2. POST /api/extract accepts JSON with text and optional previous project data. The server validates both. It sends the request to Sarvam 105B and Prism concurrently. POST /api/classify also exposes the same classification for independent clients.
3. Chat returns a JSON edit with zero-based row indexes. A new index must be the next position. Zod rejects unexpected fields, invalid units, nonpositive dimensions and fractional counts. The merge copies the previous project, applies the edit, and validates the whole result before the browser replaces its state. An unsuccessful request leaves the previous data available.
4. Prism selects complete, missing, ambiguous, correction or incompatible. A missing or ambiguous decision asks for clarification. Correction uses the previous rows as context. Incompatible prompts the user to check stock. A complete decision still passes through local checks. Missing values use null.
5. Material comparisons ignore case. An offcut with a different material or thickness is flagged. Omitted offcut material inherits the project material. An explicit unknown requires review. Compatibility covers material and thickness only. Size fit, grain, saw kerf and sheet placement are future work.

## Boundaries

The SDK client and API key stay in server modules. Timeouts and provider errors become short messages without upstream bodies. The app writes no audio or transcripts to disk. Sarvam processes submitted data. The illustration in the initial view is a drawing. Once dimensions exist, SVG rectangles use a separate scale for each piece. No packing or cost computation occurs.
