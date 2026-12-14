import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import { Turnstile, Wordmark } from "./components/logo";
import { REPO_URL } from "./lib/site";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
];

// The logo is the way home; the home page is the tool list, so there is no Tools link.
const NAV = [{ to: "/about", label: "About" }];

const FOOTER_LINKS = [
  { to: "/about", label: "About" },
  { to: "/privacy", label: "Privacy" },
  { to: "/about#licence", label: "Licence" },
  { to: "/feedback", label: "Send feedback" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light dark" />
        <Meta />
        <Links />
      </head>
      <body className="flex min-h-screen flex-col bg-background text-foreground">
        <a href="#main" className="sr-only font-sans focus:not-sr-only focus:absolute focus:bg-background focus:p-2">
          Skip to content
        </a>
        <header className="masthead">
          <nav aria-label="Main" className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 pt-6 pb-10 sm:px-8">
            <Link
              to="/"
              aria-label="philosophy.tools home"
              className="text-[2.125rem] leading-none whitespace-nowrap text-band-foreground hover:opacity-90"
            >
              <Turnstile />
              <Wordmark />
            </Link>
            <ul className="flex gap-6 font-sans text-[1.05rem]">
              {NAV.map(({ to, label }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end
                    className="small-caps-title text-band-foreground underline-offset-4 hover:underline aria-[current=page]:underline"
                  >
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-6 py-10 sm:px-8 sm:py-12">
          {children}
        </main>
        <footer className="mx-auto w-full max-w-5xl px-6 pt-4 pb-8 text-center font-sans text-[15px] text-muted-foreground sm:px-8">
          <div className="ornament mb-4" aria-hidden="true">
            &#x2767;
          </div>
          <nav aria-label="Site">
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1">
              {FOOTER_LINKS.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="prose-link">
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={REPO_URL} className="prose-link">
                  Source on GitHub
                </a>
              </li>
            </ul>
          </nav>
          <p className="mt-2" data-testid="creator-credit">
            Made by{" "}
            <a href="https://bhritchie.com" className="prose-link">
              Brendan Ritchie
            </a>
          </p>
        </footer>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Something went wrong";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "Page not found" : `Error ${error.status}`;
    details =
      error.status === 404
        ? "There is no page at this address."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <div>
      <h1 className="text-4xl leading-tight font-bold">{message}</h1>
      <p className="mt-3">{details}</p>
      <p className="mt-6">
        <Link to="/" className="prose-link">
          Go to the home page
        </Link>
      </p>
      {stack && (
        <pre className="mt-6 w-full overflow-x-auto p-4 text-xs">
          <code>{stack}</code>
        </pre>
      )}
    </div>
  );
}
