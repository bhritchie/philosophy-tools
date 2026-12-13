import * as schema from "@philosophy-tools/db";
import { drizzle } from "drizzle-orm/d1";

/** The site's D1 database (the `DB` binding). Create one per request; never keep it global. */
export function getDb(env: Pick<Env, "DB">) {
  return drizzle(env.DB, { schema });
}
