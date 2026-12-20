export type TabNavKey = "ArrowRight" | "ArrowLeft" | "Home" | "End";

/**
 * Pure WAI-ARIA horizontal tablist keyboard index resolver.
 * Returns the next focused/selected tab index or null if the key is unrelated.
 */
export function resolveTabKeyIndex(
  currentIndex: number,
  totalTabs: number,
  key: string,
): number | null {
  if (totalTabs <= 0) return null;
  const safeCurrent = Math.max(0, Math.min(totalTabs - 1, currentIndex));

  switch (key) {
    case "ArrowRight":
      return (safeCurrent + 1) % totalTabs;
    case "ArrowLeft":
      return (safeCurrent - 1 + totalTabs) % totalTabs;
    case "Home":
      return 0;
    case "End":
      return totalTabs - 1;
    default:
      return null;
  }
}
