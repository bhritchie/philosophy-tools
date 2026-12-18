import { cn } from "@philosophy-tools/ui";
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useRef, useState } from "react";

interface Drag {
  id: string;
  from: number;
  to: number;
  /** How far the pointer has moved since the drag began. */
  dy: number;
  startY: number;
  /** Row midpoints and the dragged row's height, measured when the drag began. */
  mids: number[];
  height: number;
}

/**
 * Drag-to-reorder for a list whose rows are the direct children of `listRef`.
 * The dragged row follows the pointer and the rows it passes slide aside; the
 * handle also moves its row with the arrow keys, Home and End.
 */
export function useReorder(count: number, onMove: (id: string, to: number) => void) {
  const listRef = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const last = count - 1;

  function offset(k: number): number {
    if (!drag) return 0;
    if (k === drag.from) return drag.dy;
    if (drag.from < k && k <= drag.to) return -drag.height;
    if (drag.to <= k && k < drag.from) return drag.height;
    return 0;
  }

  function handleProps(id: string, i: number) {
    return {
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const rows = Array.from(listRef.current?.children ?? []) as HTMLElement[];
        const rects = rows.map((row) => row.getBoundingClientRect());
        setDrag({
          id,
          from: i,
          to: i,
          dy: 0,
          startY: e.clientY,
          mids: rects.map((r) => r.top + r.height / 2),
          height: rects[i]?.height ?? 0,
        });
      },
      onPointerMove(e: PointerEvent<HTMLButtonElement>) {
        if (!drag) return;
        const dy = e.clientY - drag.startY;
        const centre = (drag.mids[drag.from] ?? 0) + dy;
        // The dragged row lands after every other row whose middle it has passed.
        const to = drag.mids.filter((mid, k) => k !== drag.from && mid < centre).length;
        setDrag({ ...drag, dy, to });
      },
      onPointerUp() {
        if (drag && drag.to !== drag.from) onMove(drag.id, drag.to);
        setDrag(null);
      },
      onPointerCancel() {
        setDrag(null);
      },
      onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
        const keys: Record<string, number> = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: last };
        const to = keys[e.key];
        if (to === undefined) return;
        e.preventDefault();
        if (to >= 0 && to <= last && to !== i) onMove(id, to);
      },
    };
  }

  function rowProps(id: string, i: number): { style?: CSSProperties; className: string } {
    const dragging = drag?.id === id;
    return {
      style: drag ? { transform: `translateY(${offset(i)}px)` } : undefined,
      className: cn(
        "relative flex items-center gap-1 bg-background py-1 pr-1 pl-1.5",
        drag && !dragging && "transition-transform duration-150",
        dragging && "z-10 rounded-sm bg-card shadow-md ring-1 ring-border",
      ),
    };
  }

  return { listRef, handleProps, rowProps };
}

/** The grip a row is dragged by. */
export function DragHandle({ label, describedBy, ...props }: { label: string; describedBy: string } & ReturnType<ReturnType<typeof useReorder>["handleProps"]>) {
  return (
    <button
      type="button"
      className="flex min-h-7 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground active:cursor-grabbing"
      aria-label={label}
      aria-describedby={describedBy}
      {...props}
    >
      <svg aria-hidden="true" viewBox="0 0 10 16" className="h-4 w-2.5 fill-current">
        {[2, 8, 14].map((y) => (
          <g key={y}>
            <circle cx="2.5" cy={y} r="1.3" />
            <circle cx="7.5" cy={y} r="1.3" />
          </g>
        ))}
      </svg>
    </button>
  );
}
