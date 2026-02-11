export interface GstResult {
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
}

/**
 * Calculates GST breakdown.
 * @param amount The base amount (or total amount if inclusive, but we usually start with base for billing)
 * @param rate GST Rate percentage (e.g., 18)
 * @returns GstResult object
 */
export function calculateGst(baseAmount: number, rate: number): GstResult {
  const gstAmount = parseFloat(((baseAmount * rate) / 100).toFixed(2));
  const totalAmount = parseFloat((baseAmount + gstAmount).toFixed(2));
  
  return {
    baseAmount: parseFloat(baseAmount.toFixed(2)),
    gstAmount,
    totalAmount
  };
}

/**
 * Extracts base amount from a GST-inclusive total.
 */
export function reverseCalculateGst(totalAmount: number, rate: number): GstResult {
  const baseAmount = parseFloat((totalAmount / (1 + rate / 100)).toFixed(2));
  const gstAmount = parseFloat((totalAmount - baseAmount).toFixed(2));
  
  return {
    baseAmount,
    gstAmount,
    totalAmount: parseFloat(totalAmount.toFixed(2))
  };
}
