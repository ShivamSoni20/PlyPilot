import { applyEdit, type Project } from "./measurements";
import { example } from "./planner/input";

export const sampleOffcut = {
  length: 48,
  width: 24,
  quantity: 1,
  unit: "inch",
  material: "plywood",
  thicknessMm: 18,
} as const;
export const sampleProject: Project = {
  ...example,
  availableOffcuts: [sampleOffcut],
};
export const correction = "Arre purana wala 18 mm nahi, 12 mm ka hai.";

// Run the local fixture through the same schema and edit guard as a chat response.
export function demoCorrection(previous: Project) {
  if (
    previous.availableOffcuts.length !== 1 ||
    previous.availableOffcuts[0].thicknessMm !== 18
  )
    throw Error("Start with the example and one 18 mm offcut.");
  return applyEdit(
    { text: correction, previous },
    {
      availableOffcuts: [{ index: 0, thicknessMm: 12 }],
    },
  );
}
