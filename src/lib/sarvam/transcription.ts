import { z } from "zod";
import { validAudio } from "../audio";
import { Failure } from "../http";
import { client } from "./client";

const transcript = z.object({ transcript: z.string().trim().max(3000) });
const networkCodes = new Set([
  "UND_ERR_CONNECT_TIMEOUT",
  "ETIMEDOUT",
  "ECONNRESET",
  "EAI_AGAIN",
  "UND_ERR_SOCKET",
]);

function speechError(error: unknown) {
  if (!(error instanceof Error)) return error;
  const { statusCode, cause } = error as {
    statusCode?: number;
    cause?: { code?: string };
  };
  if (/timeout/i.test(error.name)) {
    return new Failure(
      504,
      "Speech transcription timed out. Try a shorter clip.",
    );
  }
  if (
    networkCodes.has(cause?.code ?? "") ||
    statusCode === 503 ||
    statusCode === 504 ||
    statusCode === 502
  ) {
    return new Failure(
      503,
      "Sarvam speech is temporarily unreachable. Please retry.",
    );
  }
  if (statusCode === 400 || statusCode === 422) {
    return new Failure(
      422,
      "Sarvam couldn't process this recording. Try a clear clip under 30 seconds.",
    );
  }
  // Keep authentication, credit and rate limit handling in the shared HTTP layer.
  return error;
}

export async function transcribe(file: File, language: string) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!validAudio(bytes))
    throw new Failure(400, "Use a mono 16 kHz PCM WAV up to 30 seconds.");

  const speech = client().speechToText;
  const request = {
    file: new File([bytes], "request.wav", { type: "audio/wav" }),
    model: "saaras:v4",
    mode: language === "mixed" ? "codemix" : "transcribe",
    language_code:
      language === "en" ? "en-IN" : language === "hi" ? "hi-IN" : "unknown",
  } as const;

  // Keep both attempts within the browser's 60 second deadline.
  for (let attempt = 0; ; attempt++) {
    let response;
    try {
      response = await speech.transcribe(request, {
        timeoutInSeconds: 25,
        maxRetries: 0,
      });
    } catch (error) {
      const failure = speechError(error);
      if (
        attempt === 0 &&
        failure instanceof Failure &&
        [503, 504].includes(failure.status)
      )
        continue;
      throw failure;
    }

    const result = transcript.parse(response);
    if (!result.transcript)
      throw new Failure(
        422,
        "No speech detected. Record again closer to the microphone.",
      );
    return result;
  }
}
