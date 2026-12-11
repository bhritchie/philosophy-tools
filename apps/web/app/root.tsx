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
      <body className="flex min-h-screen flex-col bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
          Skip to content
        </a>
        <header className="border-b border-neutral-200 dark:border-neutral-800">
          <nav aria-label="Main" className="mx-auto flex max-w-4xl items-center justify-between p-4">
            <Link to="/" className="font-semibold">
              Philosophy Tools
            </Link>
            <NavLink to="/tools" className={({ isActive }) => (isActive ? "underline underline-offset-4" : "")}>
              Tools
            </NavLink>
          </nav>
        </header>
        <main id="main" className="mx-auto w-full max-w-4xl flex-1 p-4 py-8">
          {children}
        </main>
        <footer className="border-t border-neutral-200 p-4 text-center text-sm text-neutral-500 dark:border-neutral-800">
          Philosophy Tools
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
      <h1 className="text-3xl font-semibold tracking-tight">{message}</h1>
      <p className="mt-3">{details}</p>
      <p className="mt-6">
        <Link to="/" className="underline underline-offset-4">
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
