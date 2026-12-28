import { missing } from "../conversation";
import { client, options } from "./client";
import { decisions, type Input } from "../measurements";
import { z } from "zod";
export async function classify(input: Input) {
  const response = await client().decisions.create(
    {
      model: "sarvam-prism",
      state: JSON.stringify(
        input.followUp && input.previous
          ? { ...input, answerTo: missing(input.previous) }
          : input,
      ),
      questions: {
        intent: {
          type: "choice",
          instructions:
            "Classify the latest woodworking request given previous project data. Prefer correction for edits.",
          criteria: {
            complete: "Clear and fully measured",
            missing: "Necessary measurements missing",
            ambiguous: "Unclear sizes or referent",
            correction: "Updates previous information",
            incompatible:
              "Available stock conflicts with requested material or thickness",
          },
        },
      },
    },
    options,
  );
  return z
    .object({ type: z.literal("choice"), choice: decisions })
    .parse(response.answers.intent).choice;
}
