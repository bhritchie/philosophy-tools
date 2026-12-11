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
import "./app.css";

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
            <Link to="/" className="text-2xl font-bold tracking-[-0.01em] text-band-foreground hover:opacity-90">
              Philosophy Tools
            </Link>
            <NavLink
              to="/tools"
              className={({ isActive }) =>
                `small-caps-title text-lg text-band-foreground ${isActive ? "underline underline-offset-4" : "opacity-85 hover:opacity-100"}`
              }
            >
              Tools
            </NavLink>
          </nav>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-6 py-10 sm:px-8 sm:py-12">
          {children}
        </main>
        <footer className="mx-auto w-full max-w-5xl px-6 pt-4 pb-8 text-center font-sans text-[15px] text-muted-foreground sm:px-8">
          <div className="ornament mb-4" aria-hidden="true">
            &#x2767;
          </div>
          <p data-testid="creator-credit">
            Made by{" "}
            <a href="https://bhritchie.com" className="prose-link">
              Brendan Ritchie
            </a>
          </p>
          <p className="mt-1" data-testid="privacy-note">
            No cookies and no accounts. We count anonymous page views with Cloudflare Web Analytics.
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
