/**
 * Pure immutable helper to reorder an automation step list by moving the item
 * at `fromIndex` to `toIndex`. Returns a shallow copy with the item placed at
 * `toIndex`, or the original array reference when indices are invalid or equal.
 */
export function moveAutomationStep<T>(
  steps: readonly T[],
  fromIndex: number,
  toIndex: number,
): T[] {
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= steps.length ||
    toIndex >= steps.length ||
    fromIndex === toIndex
  ) {
    return [...steps];
  }
  const next = [...steps];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}
