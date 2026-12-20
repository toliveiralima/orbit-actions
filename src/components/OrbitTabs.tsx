import { useLayoutEffect, useRef, useState } from "react";
import { resolveTabKeyIndex } from "../core/tabNavigation";

export interface OrbitTabItem<T extends string> {
  id: T;
  label: string;
}

interface OrbitTabsProps<T extends string> {
  ariaLabel: string;
  items: readonly OrbitTabItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
}

interface TabIndicatorRect {
  left: number;
  top: number;
  width: number;
  height: number;
  ready: boolean;
}

/**
 * Accessible WAI-ARIA horizontal tablist supporting ArrowLeft, ArrowRight, Home, and End
 * with a lightweight GPU-composited sliding active indicator.
 */
export function OrbitTabs<T extends string>({
  ariaLabel,
  items,
  activeId,
  onSelect,
}: OrbitTabsProps<T>) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicator, setIndicator] = useState<TabIndicatorRect>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const activeIndex = items.findIndex((item) => item.id === activeId);
    const updateIndicator = () => {
      const btn = activeIndex >= 0 ? refs.current[activeIndex] : null;
      if (!btn || btn.offsetWidth <= 0 || btn.offsetHeight <= 0) {
        setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
        return;
      }
      const next = {
        left: btn.offsetLeft,
        top: btn.offsetTop,
        width: btn.offsetWidth,
        height: btn.offsetHeight,
        ready: true,
      };
      setIndicator((prev) =>
        prev.ready &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
    };

    updateIndicator();

    const listEl = listRef.current;
    if (typeof ResizeObserver === "undefined" || !listEl) return;
    const observer = new ResizeObserver(updateIndicator);
    observer.observe(listEl);
    return () => observer.disconnect();
  }, [activeId, items]);

  return (
    <div
      ref={listRef}
      className="orbit-tabs"
      role="tablist"
      aria-label={ariaLabel}
      data-indicator-ready={indicator.ready ? "true" : "false"}
    >
      <span
        className="orbit-tabs-indicator"
        data-ready={indicator.ready ? "true" : "false"}
        aria-hidden="true"
        style={{
          width: indicator.width || undefined,
          height: indicator.height || undefined,
          transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
        }}
      />
      {items.map((item, idx) => {
        const selected = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className="orbit-tab"
            onClick={() => onSelect(item.id)}
            onKeyDown={(e) => {
              const nextIdx = resolveTabKeyIndex(idx, items.length, e.key);
              if (nextIdx === null) return;
              e.preventDefault();
              const nextItem = items[nextIdx];
              if (nextItem) {
                onSelect(nextItem.id);
                refs.current[nextIdx]?.focus();
              }
            }}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
