/**
 * Jewellery billing — shared with backend calculator logic
 */

export interface LineItemInput {
  netWeight: number;
  rate: number;
  makingCharge: number;
  stoneCharge: number;
  discount: number;
  gstRate: number;
  quantity: number;
}

export function calculateLineItem(input: LineItemInput) {
  const metalValue = input.netWeight * input.rate * input.quantity;
  const charges = (input.makingCharge + input.stoneCharge) * input.quantity;
  const subtotal = round2(metalValue + charges - input.discount);
  const gstAmount = round2((subtotal * input.gstRate) / 100);
  const total = round2(subtotal + gstAmount);
  return { subtotal, gstAmount, total };
}

/** Derive per-gram gold rate so bill total matches the item's fixed selling price */
export function reverseCalculateRate(
  targetTotal: number,
  netWeight: number,
  makingCharge: number,
  stoneCharge: number,
  discount: number,
  gstRate: number,
  quantity: number,
): number {
  const gstMultiplier = 1 + gstRate / 100;
  const preGst = targetTotal / gstMultiplier;
  const charges = (makingCharge + stoneCharge) * quantity;
  const metalValue = preGst + discount - charges;
  const weightTotal = netWeight * quantity;
  if (weightTotal <= 0) return 0;
  return round2(metalValue / weightTotal);
}

export function resolveBillingRate(
  item: {
    sellingPrice?: number;
    netWeight: number;
    makingCharge?: number;
    stoneCharge?: number;
    metalType: string;
    purity: string;
  },
  dailyRatePerGram: number,
  gstRate = 3,
): number {
  const making = item.makingCharge ?? 0;
  const stone = item.stoneCharge ?? 0;

  // Ready-made item: selling price is the final bill amount (incl. GST)
  if (item.sellingPrice && item.sellingPrice > 0 && item.netWeight > 0) {
    return reverseCalculateRate(
      item.sellingPrice,
      item.netWeight,
      making,
      stone,
      0,
      gstRate,
      1,
    );
  }

  return dailyRatePerGram;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
