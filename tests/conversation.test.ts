import { expect, it, vi } from "vitest";
import { applyAnswer, canPlan, question } from "../src/lib/conversation";
import { defaults, example } from "../src/lib/planner/input";
import { planProject } from "../src/lib/planner";
import { sampleOffcut, sampleProject } from "../src/lib/demo";
import { planSummary, summaryText } from "../src/lib/summary";
import { POST } from "../src/app/api/summary/route";
import { transcribe } from "../src/lib/sarvam/transcription";
import { wav } from "../src/lib/audio";

const provider = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/sarvam/client", () => ({
  client: () => ({
    textToSpeech: { convert: provider },
    speechToText: { transcribe: provider },
  }),
  options: {},
}));
const previous = {
  ...example,
  availableOffcuts: [{ ...sampleOffcut, thicknessMm: null }],
};
const input = { previous, text: "Woh 12 mm ka hai", followUp: true };
it("asks only about missing stock and isolates the answer", () => {
  expect(question(previous, "hi")).toContain("पुराना बोर्ड 1");
  expect(question(previous, "mixed")).toContain("thickness");
  expect(question(example, "en")).toBe("");
  expect(question({ ...example, unit: null }, "en")).toContain("unit");
  const next = applyAnswer(input, {
    thicknessMm: 12,
    requiredPieces: [{ index: 0, width: 9 }],
    availableOffcuts: [{ index: 0, thicknessMm: 12 }],
  });
  expect(next).toEqual({
    ...previous,
    availableOffcuts: [{ ...sampleOffcut, thicknessMm: 12 }],
  });
  expect(() => applyAnswer(input, { thicknessMm: 12 })).toThrow();
  expect(previous.availableOffcuts[0].thicknessMm).toBeNull();
});
it("blocks drafts, incomplete orders, recording and unresolved review", () => {
  expect(canPlan(example, "", "", false)).toBe(true);
  expect(canPlan(previous, "", "", false)).toBe(false);
  expect(canPlan(previous, "", "", false, true)).toBe(true);
  expect(canPlan({ ...previous, unit: null }, "", "", false, true)).toBe(false);
  expect(canPlan(example, "changes", "", false)).toBe(false);
  expect(canPlan(example, "", "Recording", false)).toBe(false);
  expect(canPlan(example, "", "", true)).toBe(false);
});
it("derives money, compatible stock and exclusions from verified layouts", () => {
  const p = {
    ...sampleProject,
    availableOffcuts: [sampleOffcut, { ...sampleOffcut, thicknessMm: 12 }],
  };
  const result = planSummary(planProject(p, defaults), "en")!;
  expect(result).toMatchObject({
    offcuts: 1,
    excluded: 1,
    sheets: 1,
    savings: 240000,
    spend: 240000,
  });
  expect(summaryText(result)).toContain("grain direction");
  for (const price of [null, 0])
    expect(
      planSummary(planProject(p, { ...defaults, price }), "hi"),
    ).toMatchObject({ spend: price, savings: price });
  const partial = planProject(example, { ...defaults, length: 10 });
  expect(partial.chosen.unplaced).toHaveLength(6);
  expect(planSummary(partial, "mixed")).toBeNull();
});
it("rejects empty speech", async () => {
  provider.mockResolvedValueOnce({ transcript: "  " });
  await expect(
    transcribe(new File([wav(new Float32Array(16000))], "test.wav"), "en"),
  ).rejects.toMatchObject({ status: 422 });
});
it("rejects arbitrary audio prompts and hides service details", async () => {
  const send = (body: unknown) =>
    POST(
      new Request("http://localhost/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  const fields = planSummary(planProject(example, defaults), "en");
  expect((await send({ ...fields, text: "arbitrary" })).status).toBe(400);
  provider.mockRejectedValueOnce(
    Object.assign(Error("private"), { statusCode: 402 }),
  );
  const response = await send(fields);
  expect(response.status).toBe(402);
  expect(await response.text()).not.toContain("private");
  provider.mockResolvedValueOnce({ audios: ["invalid"] });
  expect((await send(fields)).status).toBe(502);
});
it.each(["The old board is 12 millimeters thick.", "12 mm", "12 मिलीमीटर"])(
  "keeps an explicit thickness in mm for inch panels: %s",
  (text) => {
    const result = applyAnswer({ ...input, text }, {
      availableOffcuts: [{ index: 0, thicknessMm: 1.2 }],
    });
    expect(result.availableOffcuts[0].thicknessMm).toBe(12);
    expect(result.thicknessMm).toBe(18);
  },
);
