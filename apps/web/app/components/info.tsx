import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { cn } from "@philosophy-tools/ui";

/**
 * A small ⓘ button that shows more about something on demand, in a panel
 * that floats below it. Escape or a click elsewhere closes it.
 */
export function Info({
  label,
  children,
  className,
  testId,
}: {
  /** What the panel explains, for the button's name and tooltip. */
  label: string;
  children: ReactNode;
  className?: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [right, setRight] = useState(false);
  const id = useId();
  const wrapper = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function away(e: PointerEvent) {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    }
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function toggle() {
    const box = button.current?.getBoundingClientRect();
    // Open towards the side with more room.
    setRight(box ? box.left > window.innerWidth / 2 : false);
    setOpen((o) => !o);
  }

  return (
    <span ref={wrapper} className={cn("relative inline-block align-middle", className)}>
      <button
        ref={button}
        type="button"
        className={cn(
          "inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground",
          open && "bg-muted text-foreground",
        )}
        aria-expanded={open}
        aria-controls={id}
        aria-label={label}
        title={label}
        onClick={toggle}
      >
        <InfoIcon />
      </button>
      {open && (
        <span
          id={id}
          role="note"
          className={cn(
            "absolute top-full z-20 mt-1 block w-[min(24rem,85vw)] rounded-md border border-border bg-card p-3 text-left font-serif text-[15px] font-normal normal-case tracking-normal text-foreground shadow-md",
            right ? "right-0" : "left-0",
          )}
          data-testid={testId}
        >
          {children}
        </span>
      )}
    </span>
  );
}

function InfoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6" strokeLinecap="round" />
      <circle cx="12" cy="7.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function CopyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </svg>
  );
}
