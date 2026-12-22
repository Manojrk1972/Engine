export function formatINR(value: number): string {
  return `₹${value.toLocaleString("en-IN")}`;
}

export function computeNetExtraOutflow(
  extraSpend: number,
  tipSelected: number,
  couponDiscount: number
): number {
  return extraSpend + tipSelected - couponDiscount;
}

export function assertValidRange(low: number, high: number, label: string): void {
  if (low > high) {
    throw new Error(`Invalid range for ${label}: ${low} > ${high}`);
  }
}
