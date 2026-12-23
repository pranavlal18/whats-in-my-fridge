/** Human-friendly quantity formatting (0.5 -> "0.5", 1.0 -> "1", 1.25 -> "1.25"). */
export function formatQuantity(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toString();
}

/** Scale a base ingredient quantity to the chosen serving count. */
export function scaleQuantity(quantity: number, baseServings: number, targetServings: number): number {
  if (baseServings <= 0) return quantity;
  return (quantity * targetServings) / baseServings;
}
