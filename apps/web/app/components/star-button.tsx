import { cn } from "@philosophy-tools/ui";

/** A toggle that stars or unstars a tool. Starred tools sort first on the home page. */
export function StarButton({
  title,
  starred,
  onToggle,
  className,
}: {
  title: string;
  starred: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={starred}
      aria-label={`Star ${title}`}
      title={starred ? "Starred: shown first on the home page" : "Star to show first on the home page"}
      data-testid="star-button"
      onClick={onToggle}
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-md text-primary transition-colors",
        "hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
        <path
          d="M12 2.8l2.8 5.7 6.3.9-4.55 4.43 1.07 6.27L12 17.14l-5.62 2.96 1.07-6.27L2.9 9.4l6.3-.9z"
          fill={starred ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
