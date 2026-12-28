import { describe, expect, it } from "vitest";
import { createAiLimiter } from "../src/lib/ai-limit";
import { body, Failure, handle, readRequest } from "../src/lib/http";
import { summaryInput, summaryText } from "../src/lib/summary";

describe("AI request boundaries", () => {
  it("bounds a streamed request even when content-length is absent", async () => {
    const request = new Request("http://localhost/api", {
      method: "POST",
      body: "12345",
    });
    expect(request.headers.get("content-length")).toBeNull();
    await expect(readRequest(request, 4)).rejects.toMatchObject({
      status: 413,
    });
    const json = new Request("http://localhost/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "oops",
    });
    await expect(body(json)).rejects.toMatchObject({ status: 400 });
  });

  it.each([401, 402, 403, 429, 503, 504, 502])(
    "returns a sanitized response for upstream status %s",
    async (statusCode) => {
      const response = await handle(async () => {
        throw Object.assign(Error("provider request details"), { statusCode });
      });
      expect(response.status).toBe(statusCode);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(JSON.stringify(await response.json())).not.toContain(
        "provider request details",
      );
    },
  );

  it("handles a timeout and sends rate limit retry information", async () => {
    expect(
      (
        await handle(async () => {
          throw new DOMException("deadline", "TimeoutError");
        })
      ).status,
    ).toBe(504);
    const response = await handle(async () => {
      throw new Failure(429, "Wait", 42);
    });
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("42");
  });

  it("charges weighted requests against both caps and resets on the next window", () => {
    const admit = createAiLimiter(2, 3);
    admit("a", 2, 1000);
    expect(() => admit("a", 1, 1001)).toThrow(Failure);
    admit("b", 1, 1002);
    expect(() => admit("c", 1, 1003)).toThrow(Failure);
    expect(() => admit("a", 2, 60000)).not.toThrow();
  });
});

describe("spoken purchase summary", () => {
  it("keeps free stock and an unavailable comparison distinct", () => {
    expect(
      summaryText({
        language: "en",
        offcuts: 0,
        excluded: 0,
        sheets: 0,
        spend: 0,
        savings: null,
      }),
    ).toBe(
      "New sheets to buy: 0. Compatible offcuts used: 0. Stock rows excluded: 0. Estimated purchase cost: ₹0. Savings versus new sheets only: unavailable. Check measurements and grain direction before cutting.",
    );
    expect(
      summaryText({
        language: "hi",
        offcuts: 0,
        excluded: 0,
        sheets: 1,
        spend: 240000,
        savings: 240000,
      }),
    ).toContain("₹2,400");
    expect(
      summaryText({
        language: "mixed",
        offcuts: 0,
        excluded: 0,
        sheets: 2,
        spend: 480000,
        savings: 0,
      }),
    ).toContain("₹4,800");
  });

  it("limits the API to structured purchase figures", () => {
    const input = {
      language: "en",
      offcuts: 0,
      excluded: 0,
      sheets: 2,
      spend: 480000,
      savings: 0,
    };
    expect(summaryInput.safeParse(input).success).toBe(true);
    expect(
      summaryInput.safeParse({ ...input, text: "unexpected" }).success,
    ).toBe(false);
    expect(summaryInput.safeParse({ ...input, sheets: 201 }).success).toBe(
      false,
    );
    expect(summaryInput.safeParse({ ...input, savings: 1.5 }).success).toBe(
      false,
    );
  });
});
