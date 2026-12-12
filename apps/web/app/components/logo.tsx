/*
 * Site logo: a turnstile (⊢) beside the small-caps wordmark "philosophy.tools".
 *
 * Alignment: the turnstile is an inline SVG whose crossbar is optically centred
 * on the small capitals, not on the line box. Gentium Plus has no small-caps
 * glyphs in our subset, so browsers synthesise them at about 0.43em tall
 * (70% of its 0.615em cap height). The SVG is 0.8em tall with the crossbar at
 * its middle, so `vertical-align: -0.185em` puts the crossbar at 0.215em above
 * the baseline, the middle of the small capitals.
 */
export function Turnstile({ className }: { className?: string }) {
  return (
    <svg
      viewBox="8.5 4.5 18 23"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ display: "inline", height: "0.8em", width: "0.626em", verticalAlign: "-0.185em", marginRight: "0.3em" }}
    >
      <path d="M10 6V26M10 16H25" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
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
