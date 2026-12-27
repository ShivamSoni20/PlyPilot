import { handle, Failure, readRequest } from "@/lib/http";
import { transcribe } from "@/lib/sarvam/transcription";
import { limitAi } from "@/lib/ai-limit";
export async function POST(req: Request) {
  return handle(async () => {
    const type = req.headers.get("content-type");
    if (!type?.startsWith("multipart/form-data;"))
      throw new Failure(415, "Send a multipart audio recording.");
    const bytes = await readRequest(req, 960_044 + 4096);
    const data = await new Response(bytes, {
      headers: { "content-type": type },
    })
      .formData()
      .catch(() => null);
    const file = data?.get("file");
    const language = data?.get("language");
    if (
      !(file instanceof File) ||
      !/^audio\/(webm|wav|x-wav|mpeg|mp3|mp4|ogg|flac|x-m4a)(;|$)/.test(
        file.type,
      ) ||
      typeof language !== "string" ||
      !["mixed", "hi", "en"].includes(language)
    )
      throw new Failure(400, "Select a supported audio file and language.");
    limitAi(req, 2);
    return transcribe(file, language);
  });
}
