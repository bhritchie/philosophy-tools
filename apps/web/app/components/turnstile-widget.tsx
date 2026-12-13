import { useEffect, useRef } from "react";

/**
 * Cloudflare Turnstile, rendered explicitly. Inside a form it adds the hidden
 * `cf-turnstile-response` field the server checks. Change `resetKey` to get a
 * fresh token (each token can be used only once).
 */

interface TurnstileApi {
  render(el: HTMLElement, options: { sitekey: string; theme?: "auto" | "light" | "dark"; action?: string }): string;
  remove(id: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<TurnstileApi> | undefined;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile did not load")));
    script.onerror = () => {
      loading = undefined;
      reject(new Error("Turnstile did not load"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export function TurnstileWidget({ siteKey, resetKey }: { siteKey: string; resetKey?: unknown }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id: string | undefined;
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled || !ref.current) return;
        id = api.render(ref.current, { sitekey: siteKey, theme: "auto", action: "feedback" });
      })
      .catch(() => {
        // The server rejects a missing token with a message, so nothing more to do here.
      });
    return () => {
      cancelled = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [siteKey, resetKey]);
  return <div ref={ref} data-testid="turnstile" className="min-h-[65px]" />;
}
