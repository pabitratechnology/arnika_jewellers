import { getDb } from '../database/connection';
import { goldRates, pricingRules } from '../database/schema';
import { and, desc, eq } from 'drizzle-orm';

export interface PriceBreakdown {
  metalType: string;
  purity: string;
  ratePerGram: number;
  goldWeightGrams: number;
  metalValue: number;
  diamondWeightCarats: number;
  diamondValue: number;
  makingCharges: number;
  subtotal: number;
  taxRatePercent: number;
  taxAmount: number;
  totalPrice: number;
}

export function calculateJewelleryPrice(product: {
  metalType: string;
  purity: string;
  goldWeightGrams: number;
  diamondWeightCarats: number;
  makingCharges: number;
  makingChargeType: string;
  taxRatePercent: number;
  sellingPrice: number;
  useDynamicPricing: boolean;
}, weightAdjustmentGrams = 0, priceAdjustment = 0): PriceBreakdown {
  const db = getDb();
  const effectiveWeight = Math.max(0, (product.goldWeightGrams || 0) + weightAdjustmentGrams);

  const latestRate = db
    .select()
    .from(goldRates)
    .where(and(eq(goldRates.metalType, product.metalType), eq(goldRates.purity, product.purity), eq(goldRates.isActive, true)))
    .orderBy(desc(goldRates.createdAt))
    .limit(1)
    .get();

  const rule = db
    .select()
    .from(pricingRules)
    .where(and(eq(pricingRules.metalType, product.metalType), eq(pricingRules.purity, product.purity), eq(pricingRules.isActive, true)))
    .limit(1)
    .get();

  const ratePerGram = latestRate?.ratePerGram ?? 6000;
  const diamondRate = rule?.diamondRatePerCarat ?? 68000;

  let metalValue = Math.round(effectiveWeight * ratePerGram);
  let diamondValue = Math.round((product.diamondWeightCarats || 0) * diamondRate);
  let making =
    product.makingChargeType === 'percent'
      ? Math.round((metalValue * (product.makingCharges || 12)) / 100)
      : Math.round(product.makingCharges || 0);

  let subtotal = product.useDynamicPricing
    ? metalValue + diamondValue + making + priceAdjustment
    : Math.round(product.sellingPrice + priceAdjustment);

  if (!product.useDynamicPricing) {
    // Keep breakdown transparent even for fixed-price items
    metalValue = Math.round(subtotal * 0.72);
    diamondValue = product.diamondWeightCarats > 0 ? Math.round(subtotal * 0.16) : 0;
    making = subtotal - metalValue - diamondValue;
  }

  const taxRate = product.taxRatePercent ?? 3.0;
  const taxAmount = Math.round((subtotal * taxRate) / 100);
  const totalPrice = subtotal + taxAmount;

  return {
    metalType: product.metalType,
    purity: product.purity,
    ratePerGram,
    goldWeightGrams: effectiveWeight,
    metalValue,
    diamondWeightCarats: product.diamondWeightCarats || 0,
    diamondValue,
    makingCharges: making,
    subtotal,
    taxRatePercent: taxRate,
    taxAmount,
    totalPrice,
  };
}
