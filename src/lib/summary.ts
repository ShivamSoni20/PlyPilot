import type { Estimate } from "./planner";
import { z } from "zod";
import { formatMoney } from "./comparison";

const paise = z.number().int().min(0).max(20_000_000_000_000).nullable();
export const summaryInput = z
  .object({
    language: z.enum(["en", "hi", "mixed"]),
    sheets: z.number().int().min(0).max(200),
    offcuts: z.int().min(0).max(100),
    excluded: z.int().min(0).max(40),
    spend: paise,
    savings: paise,
  })
  .strict()
  .refine((v) => v.spend !== null || v.savings === null);

export type SummaryInput = z.infer<typeof summaryInput>;

export function planSummary(
  plan: Estimate,
  language: SummaryInput["language"],
) {
  const { chosen, excludedRows, savings } = plan;
  if (!chosen.complete || chosen.unplaced.length) return null;
  return summaryInput.parse({
    language,
    sheets: chosen.purchased,
    offcuts: chosen.offcuts,
    excluded: excludedRows,
    spend: chosen.spend,
    savings,
  });
}

export function summaryText({
  language,
  sheets,
  offcuts,
  excluded,
  spend,
  savings,
}: SummaryInput) {
  const amount = (value: number | null) =>
    value === null
      ? language === "hi"
        ? "उपलब्ध नहीं"
        : "unavailable"
      : formatMoney(value);
  if (language === "hi")
    return `नई शीट खरीदनी हैं, ${sheets}। इस्तेमाल किए गए पुराने बोर्ड, ${offcuts}। बाहर रखी गई स्टॉक पंक्तियाँ, ${excluded}। अनुमानित खर्च ${amount(spend)} है। केवल नई शीट की तुलना में बचत ${amount(savings)} है। काटने से पहले माप और लकड़ी के रेशों की दिशा जाँच लें।`;
  if (language === "mixed")
    return `नई sheets खरीदनी हैं, ${sheets}। पुराने boards इस्तेमाल हुए, ${offcuts}। Stock rows बाहर रखी गईं, ${excluded}। Estimated cost ${amount(spend)} है। सिर्फ नई sheets के मुकाबले savings ${amount(savings)} है। Cutting से पहले sizes और grain direction check करें।`;
  return `New sheets to buy: ${sheets}. Compatible offcuts used: ${offcuts}. Stock rows excluded: ${excluded}. Estimated purchase cost: ${amount(spend)}. Savings versus new sheets only: ${amount(savings)}. Check measurements and grain direction before cutting.`;
}
