import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const FEEDBACK_KINDS = ["bug", "content", "idea", "other"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_STATUSES = ["new", "triaged", "spam", "replied", "closed"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

/** What the daily triage task records about a submission (docs/feedback.md). */
export interface FeedbackTriage {
  category?: string;
  summary?: string;
  issue?: number;
  pr?: number;
  note?: string;
}

/**
 * Feedback sent through /feedback. Nothing on the site reads this table back;
 * the daily triage task reads and updates it through the Cloudflare connector.
 * `email` is optional, never leaves this table for GitHub or Sentry, and is
 * erased once used or after 180 days.
 */
export const feedback = sqliteTable(
  "feedback",
  {
    /** Shown to the submitter as F-<id>. */
    id: integer("id").primaryKey({ autoIncrement: true }),
    /** Unix milliseconds. */
    createdAt: integer("created_at").notNull(),
    kind: text("kind", { enum: FEEDBACK_KINDS }).notNull(),
    /** A registered tool's slug, or null for the site in general. */
    toolSlug: text("tool_slug"),
    message: text("message").notNull(),
    email: text("email"),
    userAgent: text("user_agent"),
    /** The site's release (commit SHA) when the feedback was sent. */
    release: text("release"),
    status: text("status", { enum: FEEDBACK_STATUSES }).notNull().default("new"),
    triage: text("triage", { mode: "json" }).$type<FeedbackTriage>(),
    /** Keyed hash of the sender's IP, rotated daily; used only for rate limits. */
    ipHash: text("ip_hash").notNull(),
  },
  (t) => [index("feedback_ip_hash_created_at").on(t.ipHash, t.createdAt), index("feedback_status").on(t.status)],
);

export type FeedbackRow = typeof feedback.$inferSelect;
export type NewFeedbackRow = typeof feedback.$inferInsert;
