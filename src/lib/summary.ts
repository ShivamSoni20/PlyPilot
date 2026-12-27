import { z } from "zod";
import { formatMoney } from "./comparison";

const paise = z.number().int().min(0).max(20_000_000_000_000).nullable();
export const summaryInput = z
  .object({
    language: z.enum(["en", "hi", "mixed"]),
    sheets: z.number().int().min(0).max(200),
    spend: paise,
    savings: paise,
  })
  .strict();

export type SummaryInput = z.infer<typeof summaryInput>;

export function summaryText({
  language,
  sheets,
  spend,
  savings,
}: SummaryInput) {
  const money = (value: number | null) =>
    value === null ? "unavailable" : formatMoney(value);
  if (language === "hi") {
    const amount = (value: number | null) =>
      value === null ? "उपलब्ध नहीं" : formatMoney(value);
    return `खरीदने के लिए नई शीट की संख्या ${sheets} है। अनुमानित खर्च ${amount(spend)} है। अनुमानित बचत ${amount(savings)} है।`;
  }
  if (language === "mixed") {
    const amount = (value: number | null) =>
      value === null ? "अभी उपलब्ध नहीं" : formatMoney(value);
    return `नई sheets खरीदनी हैं, ${sheets}। Purchase estimate ${amount(spend)} है। Estimated savings ${amount(savings)} है।`;
  }
  return `New sheets to buy: ${sheets}. Estimated purchase cost: ${money(spend)}. Estimated spend avoided: ${money(savings)}.`;
}
