import {
  applyEdit,
  patch,
  type Decision,
  type Input,
  type Project,
} from "./measurements";
import type { SummaryInput } from "./summary";

type Language = SummaryInput["language"];
const fields = {
  material: ["material", "सामग्री", "material"],
  unit: ["size unit", "माप की इकाई", "size unit"],
  thicknessMm: ["thickness in mm", "मोटाई (मिमी)", "thickness (mm)"],
  length: ["length", "लंबाई", "length"],
  width: ["width", "चौड़ाई", "width"],
  quantity: ["quantity", "संख्या", "quantity"],
};
type Field = keyof typeof fields;
type Group = "requiredPieces" | "availableOffcuts";
type Target = { field: Field; group?: Group; index?: number };

export function missing(p: Project): Target | undefined {
  for (const field of ["material", "unit", "thicknessMm"] as const)
    if (p[field] === null) return { field };
  for (const group of ["requiredPieces", "availableOffcuts"] as const) {
    for (const [index, row] of p[group].entries()) {
      for (const field of [
        "thicknessMm",
        "material",
        "unit",
        "length",
        "width",
        "quantity",
      ] as const)
        if (field in row && Reflect.get(row, field) === null)
          return { group, index, field };
    }
  }
}

export function question(p: Project, language: Language, decision?: Decision) {
  const i = language === "en" ? 0 : language === "hi" ? 1 : 2;
  if (decision === "ambiguous")
    return [
      "Which row and measurement should change?",
      "किस पंक्ति का कौन सा माप बदलें?",
      "Kaunsi row ka kaunsa size badalna hai?",
    ][i];
  const target = missing(p);
  if (!target && !p.requiredPieces.length)
    return [
      "What pieces do you need?",
      "कौन से टुकड़े चाहिए?",
      "Kaunse pieces chahiye?",
    ][i];
  if (!target)
    return decision === "missing"
      ? [
          "Can you confirm the sizes and counts?",
          "क्या माप और संख्या सही हैं?",
          "Sizes aur quantity sahi hain?",
        ][i]
      : "";
  const { group, index, field } = target;
  const label =
    group === "availableOffcuts"
      ? ["Offcut", "पुराना बोर्ड", "Purana board"]
      : group
        ? ["Piece", "टुकड़ा", "Piece"]
        : ["Project", "प्रोजेक्ट", "Project"];
  const subject = label[i] + (index === undefined ? "" : " " + (index + 1));
  const name = fields[field][i];
  return [
    subject + " — what is the " + name + "?",
    subject + " — " + name + " क्या है?",
    subject + " — " + name + " kya hai?",
  ][i];
}

// A focused answer may fill only the field the carpenter was asked about.
export function applyAnswer(input: Input, raw: unknown) {
  const target = input.followUp && input.previous && missing(input.previous);
  if (!target) return applyEdit(input, raw);
  const edit = patch.parse(raw);
  const { group, index, field } = target;
  const row = group ? edit[group]?.find((item) => item.index === index) : edit;
  let value = row && Reflect.get(row, field);
  if (value == null) throw Error("Missing answer");
  // Thickness is always in mm, independent of the panel display unit.
  if (field === "thicknessMm") {
    const literal = input.text.match(/^\D*?(\d+(?:\.\d+)?)\s*(?:mm\b|millimet(?:er|re)s?\b|मिलीमीटर|मिमी)[^\d]*$/i);
    if (literal && !/[-−/+,]|\b(?:not|no|nahi|nahin|minus)\b|नहीं|नही/i.test(input.text))
      value = Number(literal[1]);
  }
  return applyEdit(
    input,
    group ? { [group]: [{ index, [field]: value }] } : { [field]: value },
  );
}

export function canPlan(
  p: Project,
  draft: string,
  busy: string,
  review: boolean,
  omitIncomplete = false,
) {
  return (
    !busy &&
    !draft.trim() &&
    !review &&
    !!p.requiredPieces.length &&
    (!missing(p) ||
      (omitIncomplete && missing(p)?.group === "availableOffcuts"))
  );
}
