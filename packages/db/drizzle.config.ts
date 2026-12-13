import { defineConfig } from "drizzle-kit";

// `pnpm --filter @philosophy-tools/db generate` writes SQL migrations to
// ./migrations. GitHub Actions applies them with `wrangler d1 migrations apply`
// (never an agent session; see CLAUDE.md).
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/schema.ts",
  out: "./migrations",
});
