/*
 * Site logo: a turnstile (⊢) beside the small-caps wordmark "philosophy.tools".
 *
 * The turnstile is drawn to the height of the small capitals: its foot sits on
 * the baseline and its top on the small-cap line, so its crossbar falls at
 * their middle. Gentium Plus has no small-caps glyphs in our subset, so
 * browsers synthesise them at about 0.43em tall (70% of its 0.615em cap
 * height). The stroke matches the letters' stems (about 0.06em).
 */
export function Turnstile({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 23"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ display: "inline", height: "0.43em", width: "0.3em", verticalAlign: "0", marginRight: "0.32em" }}
    >
      <path d="M1.6 1.6V21.4M1.6 11.5H14.4" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="square" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="small-caps-title" data-testid="wordmark">
      philosophy<span className="text-band-accent">.</span>tools
    </span>
  );
}
