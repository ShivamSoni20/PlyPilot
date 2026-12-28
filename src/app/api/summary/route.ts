import { limitAi } from "../../../lib/ai-limit";
import { body, Failure, handle } from "../../../lib/http";
import { client, options } from "../../../lib/sarvam/client";
import { summaryInput, summaryText } from "../../../lib/summary";

const speaker = {
  en: "simran_en_customer",
  hi: "aparna_hi_customer",
  mixed: "simran_enhi_customer",
} as const;

export async function POST(req: Request) {
  return handle(async () => {
    const parsed = summaryInput.safeParse(await body(req));
    if (!parsed.success)
      throw new Failure(400, "Check the confirmed purchase figures.");
    const input = parsed.data;
    limitAi(req, 1);
    const { audios } = await client().textToSpeech.convert(
      {
        text: summaryText(input),
        model: "bulbul:v4-flash",
        language_code: input.language === "en" ? "en-IN" : "hi-IN",
        speaker: speaker[input.language],
        output_audio_codec: "wav",
        enable_preprocessing: true,
      },
      options,
    );
    const audio = audios[0];
    if (!audio || !audio.startsWith("UklGR"))
      throw new Failure(502, "Sarvam did not return playable audio.");
    return { audio };
  });
}
