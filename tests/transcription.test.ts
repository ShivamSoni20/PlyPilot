import { beforeEach, expect, it, vi } from "vitest";
import { wav } from "../src/lib/audio";
import { handle } from "../src/lib/http";
import { transcribe } from "../src/lib/sarvam/transcription";

const speech = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/sarvam/client", () => ({
  client: () => ({ speechToText: { transcribe: speech } }),
}));

const clip = new File([wav(new Float32Array(16000))], "clip.wav", {
  type: "audio/wav",
});
beforeEach(() => {
  speech.mockReset();
});

it.each([
  ["en", "en-IN", "transcribe"],
  ["hi", "hi-IN", "transcribe"],
  ["mixed", "unknown", "codemix"],
])(
  "recovers from connection failure with the same audio for %s",
  async (language, code, mode) => {
    speech
      .mockRejectedValueOnce(
        new Error("fetch failed", {
          cause: { code: "UND_ERR_CONNECT_TIMEOUT" },
        }),
      )
      .mockResolvedValueOnce({
        transcript: "  plywood  ",
        request_id: "private",
      });
    expect(await transcribe(clip, language)).toEqual({ transcript: "plywood" });
    expect(speech).toHaveBeenCalledTimes(2);
    const [request] = speech.mock.calls[0];
    expect(request).toMatchObject({
      model: "saaras:v4",
      language_code: code,
      mode,
    });
    expect(request.file).toBe(speech.mock.calls[1][0].file);
    expect(await request.file.arrayBuffer()).toEqual(await clip.arrayBuffer());
  },
);

it("stops after two timeouts", async () => {
  speech.mockRejectedValue(new DOMException("private", "TimeoutError"));
  const res = await handle(() => transcribe(clip, "en"));
  expect(res.status).toBe(504);
  expect(speech).toHaveBeenCalledTimes(2);
});

it.each([400, 422, 429, 401])(
  "does not replay a %i response",
  async (statusCode) => {
    speech.mockRejectedValue(
      Object.assign(new Error("private"), { statusCode }),
    );
    const res = await handle(() => transcribe(clip, "en"));
    expect(res.status).toBe(statusCode === 400 ? 422 : statusCode);
    expect(await res.text()).not.toContain("private");
    expect(speech).toHaveBeenCalledTimes(1);
  },
);

it("offers another recording for a blank transcript", async () => {
  speech.mockResolvedValue({ transcript: "  " });
  const res = await handle(() => transcribe(clip, "mixed"));
  expect(res.status).toBe(422);
  expect(await res.text()).toContain("No speech");
});

it("blocks invalid WAV uploads before calling Sarvam", async () => {
  await expect(
    transcribe(new File(["bad"], "bad.wav"), "hi"),
  ).rejects.toMatchObject({ status: 400 });
  expect(speech).not.toHaveBeenCalled();
});
