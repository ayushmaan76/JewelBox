import { describe, expect, it } from 'vitest';
import { calculateLineItem, reverseCalculateRate } from './billing.calculator';

describe('BillingCalculator', () => {
  it('calculates line item with GST', () => {
    const result = calculateLineItem({
      netWeight: 10,
      rate: 6600,
      makingCharge: 2500,
      stoneCharge: 1500,
      discount: 0,
      gstRate: 3,
      quantity: 1,
      costPrice: 60000,
    });

    expect(result.subtotal).toBe(70000);
    expect(result.gstAmount).toBe(2100);
    expect(result.total).toBe(72100);
    expect(result.profit).toBe(12100);
  });

  it('reverse calculates rate from target price', () => {
    const rate = reverseCalculateRate(72100, 10, 2500, 1500, 0, 3, 1);
    expect(rate).toBe(6600);
  });
});
