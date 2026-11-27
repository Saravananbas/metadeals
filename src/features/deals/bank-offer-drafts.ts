import { paiseToRupeeInputString, rupeesToPaise } from "./currency";
import { needsBank, type BankOfferInput } from "./validation";

// The bank-offer rows of the deal form and their conversion to the server's shape. Plain functions (no React), so tests can use them.
export type BankOption = { id: string; name: string; logoUrl: string | null; active: boolean };
/** One row of the editor; money is typed in rupees, the date as YYYY-MM-DD. */
export type BankOfferDraft = {
  bankId: string; cardType: BankOfferInput["cardType"]; discountType: BankOfferInput["discountType"];
  amount: string; percent: string; cap: string; minOrder: string; code: string; terms: string; validUntil: string;
};

export const newBankOfferDraft = (): BankOfferDraft => ({ bankId: "", cardType: "CREDIT", discountType: "FLAT", amount: "", percent: "", cap: "", minOrder: "", code: "", terms: "", validUntil: "" });

type SavedOffer = { bankId: string; cardType: string; discountType: string; flatMinor: number | null; percent: number | null; capMinor: number | null; minOrderMinor: number | null; code: string | null; terms: string | null; validUntil: string | Date | null };

export function draftsFromSaved(offers: SavedOffer[] | undefined): BankOfferDraft[] {
  return (offers ?? []).map((o) => ({
    bankId: o.bankId, cardType: o.cardType as BankOfferDraft["cardType"], discountType: o.discountType as BankOfferDraft["discountType"],
    amount: o.flatMinor ? paiseToRupeeInputString(o.flatMinor) : "", percent: o.percent ? String(o.percent) : "", cap: o.capMinor ? paiseToRupeeInputString(o.capMinor) : "",
    minOrder: o.minOrderMinor ? paiseToRupeeInputString(o.minOrderMinor) : "", code: o.code ?? "", terms: o.terms ?? "",
    validUntil: o.validUntil ? new Date(o.validUntil).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "",
  }));
}

/** Rows to the server's shape. A row that is not complete stops the save with a message that names it. */
export function draftsToInput(drafts: BankOfferDraft[]): BankOfferInput[] {
  return drafts.map((d, i) => {
    const label = `Bank offer ${i + 1}`;
    if (needsBank(d.cardType) && !d.bankId) throw new Error(`${label}: choose a bank.`);
    const flat = d.discountType === "FLAT" ? rupeesToPaise(d.amount || "0") : null;
    const percent = d.discountType === "PERCENT" ? Math.round(Number(d.percent)) : null;
    if (d.discountType === "FLAT" && !flat) throw new Error(`${label}: enter the discount amount.`);
    if (d.discountType === "PERCENT" && !(percent && percent >= 1 && percent <= 100)) throw new Error(`${label}: enter a percentage between 1 and 100.`);
    return {
      bankId: needsBank(d.cardType) ? d.bankId : null, cardType: d.cardType, discountType: d.discountType, flatMinor: flat, percent,
      capMinor: d.discountType === "PERCENT" && d.cap ? rupeesToPaise(d.cap) : null,
      minOrderMinor: d.minOrder ? rupeesToPaise(d.minOrder) : null,
      code: d.code.trim() || null, terms: d.terms.trim() || null,
      // The offer lasts through the end of its last day, Indian time.
      validUntil: d.validUntil ? `${d.validUntil}T23:59:59+05:30` : null,
    };
  });
}

