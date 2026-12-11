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
        <header className="border-b border-border">
          <nav aria-label="Main" className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4 font-sans text-[15px] sm:px-8">
            <Link to="/" className="font-serif text-xl font-semibold">
              Philosophy Tools
            </Link>
            <NavLink to="/tools" className={({ isActive }) =>
                isActive ? "text-foreground underline underline-offset-4" : "text-muted-foreground hover:text-foreground"
              }>
              Tools
            </NavLink>
          </nav>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-6 py-12 sm:px-8 sm:py-14">
          {children}
        </main>
        <footer className="border-t border-border px-6 py-5 text-center font-sans text-sm text-muted-foreground">
          <p>Philosophy Tools</p>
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
      <h1 className="text-4xl font-semibold leading-tight">{message}</h1>
      <p className="mt-3">{details}</p>
      <p className="mt-6">
        <Link to="/" className="text-primary underline underline-offset-4">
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
