export class Failure extends Error {
  constructor(
    public status: number,
    message: string,
    public retryAfter?: number,
  ) {
    super(message);
  }
}

const providerErrors: Record<number, string> = {
  401: "Sarvam authentication failed. You can continue with manual entry.",
  402: "Sarvam credits are exhausted. You can continue with manual entry.",
  403: "Sarvam authentication failed. You can continue with manual entry.",
  429: "Sarvam is busy. Try again shortly or continue with manual entry.",
  503: "Sarvam is temporarily unavailable. You can continue with manual entry.",
  504: "Sarvam timed out. Try again or continue with manual entry.",
};

export async function handle(action: () => Promise<unknown>) {
  try {
    return Response.json(await action(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const timeout = error instanceof Error && /timeout|abort/i.test(error.name);
    const status = timeout
      ? 504
      : Number((error as { statusCode?: number } | null)?.statusCode);
    const failure =
      error instanceof Failure
        ? error
        : new Failure(
            providerErrors[status] ? status : 502,
            providerErrors[status] ??
              "Could not interpret the Sarvam response. Please retry or enter the cuts manually.",
          );
    const headers = new Headers({ "Cache-Control": "no-store" });
    if (failure.retryAfter !== undefined)
      headers.set("Retry-After", String(failure.retryAfter));
    return Response.json(
      { error: failure.message },
      { status: failure.status, headers },
    );
  }
}

export async function readRequest(req: Request, limit: number) {
  const tooLarge = () => new Failure(413, "Request too large.");
  if (Number(req.headers.get("content-length")) > limit) throw tooLarge();
  if (!req.body) return new Uint8Array();

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        await reader.cancel().catch(() => {});
        throw tooLarge();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export async function body(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    throw new Failure(415, "Send JSON.");
  const raw = new TextDecoder().decode(await readRequest(req, 64_000));
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new Failure(400, "Invalid JSON.");
  }
}
