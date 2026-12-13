/**
 * Saves a feedback submission (docs/feedback.md). Never log or report the
 * message or email: Sentry gets neither (CLAUDE.md).
 */
import { feedback } from "@philosophy-tools/db";
import { and, count, eq, gt, sql } from "drizzle-orm";
import { data } from "react-router";

import { tools } from "~/tools/registry";
import { getDb } from "./db.server";
import {
  feedbackRef,
  type FieldErrors,
  hashIp,
  isBot,
  parseFeedback,
  TURNSTILE_FIELD,
  turnstileKeys,
  verifyTurnstile,
  withinRateLimit,
} from "./feedback";

export type FeedbackActionData =
  | { sent: true; ref: string | null }
  | { sent: false; errors?: FieldErrors; formError?: string };

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** The Worker's secrets as this module reads them; TURNSTILE_SECRET_KEY is set in the Cloudflare dashboard. */
type FeedbackEnv = Pick<Env, "DB"> & { TURNSTILE_SECRET_KEY?: string };

export async function submitFeedback(request: Request, env: FeedbackEnv) {
  const form = await request.formData();

  // Bots that fill the hidden field get a plain thank-you and nothing is saved.
  if (isBot(form)) return { sent: true, ref: null } satisfies FeedbackActionData;

  const parsed = parseFeedback(
    form,
    tools.map((t) => t.slug),
  );
  if (!parsed.ok) return data<FeedbackActionData>({ sent: false, errors: parsed.errors }, { status: 400 });

  const { secret } = turnstileKeys(__SENTRY_ENVIRONMENT__, env.TURNSTILE_SECRET_KEY);
  if (!secret) {
    console.error("Feedback is unavailable: the TURNSTILE_SECRET_KEY secret is not set.");
    return data<FeedbackActionData>(
      { sent: false, formError: "Feedback is temporarily unavailable. Please try again later." },
      { status: 503 },
    );
  }

  const ip = request.headers.get("CF-Connecting-IP");
  const token = form.get(TURNSTILE_FIELD);
  if (!(await verifyTurnstile(typeof token === "string" ? token : "", secret, ip))) {
    return data<FeedbackActionData>(
      {
        sent: false,
        formError: "We couldn't confirm that you're not a bot. Please wait for the check to finish and send again.",
      },
      { status: 400 },
    );
  }

  const now = new Date();
  const ipHash = await hashIp(ip ?? "unknown", secret, now);
  const db = getDb(env);
  const since = now.getTime();
  const [recent] = await db
    .select({
      hour: sql<number>`coalesce(sum(${feedback.createdAt} > ${since - HOUR}), 0)`,
      day: count(),
    })
    .from(feedback)
    .where(and(eq(feedback.ipHash, ipHash), gt(feedback.createdAt, since - DAY)));
  if (recent && !withinRateLimit(Number(recent.hour), recent.day)) {
    return data<FeedbackActionData>(
      { sent: false, formError: "You've sent a lot of feedback recently. Please try again later." },
      { status: 429 },
    );
  }

  const { kind, toolSlug, message, email } = parsed.value;
  const [row] = await db
    .insert(feedback)
    .values({
      createdAt: since,
      kind,
      toolSlug,
      message,
      email,
      userAgent: request.headers.get("User-Agent")?.slice(0, 300) ?? null,
      release: __APP_VERSION__,
      ipHash,
    })
    .returning({ id: feedback.id });

  return { sent: true, ref: row ? feedbackRef(row.id) : null } satisfies FeedbackActionData;
}
