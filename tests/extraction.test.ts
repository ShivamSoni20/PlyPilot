import { expect, it, vi } from "vitest";
import { extract } from "../src/lib/sarvam/extraction";
import { review } from "../src/lib/measurements";

const complete = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/sarvam/client", () => ({
  client: () => ({ chat: { completionsV2: complete } }),
  options: { maxRetries: 0 },
}));

const input = { text: "I need four pieces of 18 mm plywood, 45 inches long. The width is unknown." };
const reply = (data: unknown) => ({ choices: [{ message: { content: JSON.stringify(data) } }] });

it("recovers an echoed request and asks for the missing width", async () => {
  complete.mockReset().mockResolvedValueOnce(reply(input)).mockResolvedValueOnce(reply({
    material: "plywood", thicknessMm: 18, unit: "inch",
    requiredPieces: [{ index: 0, length: 45, width: null, quantity: 4 }],
  }));
  const data = await extract(input);
  expect(data.requiredPieces).toEqual([{ length: 45, width: null, quantity: 4 }]);
  expect(review(data, "missing").clarificationQuestions).toEqual(["Piece 1 needs width."]);
});

it("limits malformed output recovery and rejects a second invalid response", async () => {
  complete.mockReset().mockResolvedValue(reply(input));
  await expect(extract(input)).rejects.toThrow();
  expect(complete).toHaveBeenCalledTimes(2);
});

it("does not retry provider failures", async () => {
  complete.mockReset().mockRejectedValue({statusCode: 429});
  await expect(extract(input)).rejects.toMatchObject({statusCode: 429});
  expect(complete).toHaveBeenCalledTimes(1);
});

it("distinguishes Hindi inch pairs from thickness without relabelling converted values", async () => {
  const text = "18 मिलीमीटर प्लाईवुड में 45 बाई 22 इंच के चार टुकड़े";
  for (const [length, width, unit] of [[45, 22, "inch"], [1143, 558.8, "mm"]] as const) {
    complete.mockReset().mockResolvedValue(reply({
      material: "plywood", thicknessMm: 18, unit: "mm",
      requiredPieces: [{index: 0, length, width, quantity: 4}],
    }));
    expect(await extract({text})).toMatchObject({unit, thicknessMm: 18});
  }
});
