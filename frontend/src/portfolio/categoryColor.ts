const PALETTE = ["--series-1", "--series-3", "--series-4", "--series-2", "--series-5"] as const;

/** Assigns a stable, visually distinct color per category by first-seen order, cycling the palette. */
export function categoryColor(category: string, orderedCategories: string[]): string {
  const index = orderedCategories.indexOf(category);
  const token = PALETTE[(index < 0 ? 0 : index) % PALETTE.length];
  return `var(${token})`;
}
