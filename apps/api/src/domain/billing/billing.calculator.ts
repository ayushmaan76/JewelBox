/**
 * Jewellery billing calculations — reverse rate, GST, profit
 */

export interface LineItemInput {
  netWeight: number;
  rate: number;
  makingCharge: number;
  stoneCharge: number;
  discount: number;
  gstRate: number;
  quantity: number;
  costPrice: number;
}

export interface LineItemResult {
  subtotal: number;
  gstAmount: number;
  total: number;
  profit: number;
}

export function calculateLineItem(input: LineItemInput): LineItemResult {
  const metalValue = input.netWeight * input.rate * input.quantity;
  const charges = (input.makingCharge + input.stoneCharge) * input.quantity;
  const subtotal = metalValue + charges - input.discount;
  const gstAmount = round2((subtotal * input.gstRate) / 100);
  const total = round2(subtotal + gstAmount);
  const cost = input.costPrice * input.quantity;
  const profit = round2(total - cost);

  return { subtotal: round2(subtotal), gstAmount, total, profit };
}

/** Reverse calculation: derive rate from target selling price */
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

export function calculateStockValue(
  items: { netWeight: number; rate: number; makingCharge: number; stoneCharge: number; quantity: number }[],
): number {
  return round2(
    items.reduce((sum, item) => {
      const value =
        item.netWeight * item.rate * item.quantity +
        (item.makingCharge + item.stoneCharge) * item.quantity;
      return sum + value;
    }, 0),
  );
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
