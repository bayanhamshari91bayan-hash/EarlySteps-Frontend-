/** Session figures in Arabic. */
export function percent(value: number): string {
  return `${String(Math.round(Math.max(0, Math.min(1, value)) * 100))}٪`;
}

export function count(value: number): string {
  return String(value);
}

/** «n من m». */
export function outOf(value: number, total: number): string {
  return `${String(value)} من ${String(total)}`;
}
