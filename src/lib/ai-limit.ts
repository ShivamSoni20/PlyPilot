import { isIP } from "node:net";
import { Failure } from "./http";

const windowMs = 60_000;

export function createAiLimiter(perClient: number, total: number) {
  let window = -1;
  let used = 0;
  const clients = new Map<string, number>();
  return (clientId: string, units: number, now = Date.now()) => {
    const current = Math.floor(now / windowMs);
    if (current !== window) {
      window = current;
      used = 0;
      clients.clear();
    }
    const clientUsed = clients.get(clientId) ?? 0;
    if (used + units > total || clientUsed + units > perClient) {
      throw new Failure(
        429,
        "AI request limit reached. Try again shortly or continue manually.",
        Math.ceil(((window + 1) * windowMs - now) / 1000),
      );
    }
    clients.set(clientId, clientUsed + units);
    used += units;
  };
}

const admit = createAiLimiter(12, 72);

export function limitAi(req: Request, units: number) {
  // Only trust the platform-managed address on our hosted deployment.
  const ip =
    process.env.VERCEL === "1"
      ? req.headers.get("x-vercel-forwarded-for")
      : null;
  admit(ip && isIP(ip) ? ip : "shared", units);
}
