export type Band = { label: string; min: number; max: number };

// Reference classification only; the school can change it in settings.
export const DEFAULT_BANDS: Band[] = [
  { label: "Rất thấp", min: 1, max: 1.8 },
  { label: "Thấp", min: 1.81, max: 2.6 },
  { label: "Trung bình", min: 2.61, max: 3.4 },
  { label: "Khá", min: 3.41, max: 4.2 },
  { label: "Tốt", min: 4.21, max: 5 },
];

/** Label of the band a mean falls in; a value between two bands goes to the upper one. */
export function classify(mean: number | null | undefined, bands: Band[] = DEFAULT_BANDS): string {
  if (mean == null || Number.isNaN(mean)) return "—";
  const sorted = [...bands].sort((a, b) => a.max - b.max);
  const value = Math.round(mean * 100) / 100;
  for (const band of sorted) if (value <= band.max) return band.label;
  return sorted.at(-1)?.label ?? "—";
}

/** 0-based position of the band (for colouring), -1 when unknown. */
export function bandIndex(mean: number | null | undefined, bands: Band[] = DEFAULT_BANDS): number {
  const label = classify(mean, bands);
  return [...bands].sort((a, b) => a.max - b.max).findIndex((b) => b.label === label);
}

export function completionPercent(answered: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((answered / total) * 100));
}

export function fmtScore(n: number | null | undefined): string {
  return n == null ? "—" : Number(n).toFixed(2).replace(".", ",");
}

export function fmtPercent(part: number, total: number): string {
  if (!total) return "0%";
  return `${((part / total) * 100).toFixed(1).replace(".", ",")}%`;
}
