/**
 * Feedback form rules (docs/feedback.md). Pure functions, unit tested in
 * test/feedback.test.ts; app/lib/feedback.server.ts does the I/O.
 */
import { FEEDBACK_KINDS, type FeedbackKind } from "@philosophy-tools/db";

export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 5000;
export const EMAIL_MAX = 254;
/** Per sender (by hashed IP): at most this many in an hour, and in a UTC day. */
export const LIMIT_PER_HOUR = 5;
export const LIMIT_PER_DAY = 20;
/** A hidden field people never see. Anything in it means a bot. */
export const HONEYPOT_FIELD = "website";
export const TURNSTILE_FIELD = "cf-turnstile-response";

export const KIND_LABELS: Record<FeedbackKind, string> = {
  bug: "Something is broken",
  content: "A correction to the content",
  idea: "An idea or request",
  other: "Something else",
};

/**
 * Cloudflare's dummy Turnstile keys: always pass, and accept only each other.
 * https://developers.cloudflare.com/turnstile/troubleshooting/testing/
 */
export const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";
export const TURNSTILE_TEST_SECRET_KEY = "1x0000000000000000000000000000000AA";
/** The philosophy.tools widget's site key. Public by design. */
export const TURNSTILE_SITE_KEY = "0x4AAAAAAGt82NsOMxA1T3Zw";

/** Production uses the real widget; previews, local dev and tests use the dummy keys. */
export function turnstileKeys(
  environment: string,
  secret: string | undefined,
): { siteKey: string; secret: string | undefined } {
  if (environment === "production") return { siteKey: TURNSTILE_SITE_KEY, secret };
  return { siteKey: TURNSTILE_TEST_SITE_KEY, secret: TURNSTILE_TEST_SECRET_KEY };
}

export interface FeedbackInput {
  kind: FeedbackKind;
  toolSlug: string | null;
  message: string;
  email: string | null;
}

export type FieldErrors = Partial<Record<"kind" | "tool" | "message" | "email", string>>;

export type ParseResult =
  | { ok: true; value: FeedbackInput }
  | { ok: false; errors: FieldErrors };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(form: FormData, name: string): string {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
}

/** Validates the form. `toolSlugs` are the registered tools a submission may name. */
export function parseFeedback(form: FormData, toolSlugs: readonly string[]): ParseResult {
  const errors: FieldErrors = {};

  const kind = field(form, "kind");
  if (!(FEEDBACK_KINDS as readonly string[]).includes(kind)) errors.kind = "Choose what kind of feedback this is.";

  const tool = field(form, "tool");
  if (tool !== "" && !toolSlugs.includes(tool)) errors.tool = "Choose a tool from the list.";

  const message = field(form, "message");
  if (message.length < MESSAGE_MIN) errors.message = `Write at least ${MESSAGE_MIN} characters.`;
  else if (message.length > MESSAGE_MAX) errors.message = `Keep it under ${MESSAGE_MAX.toLocaleString("en")} characters.`;

  const email = field(form, "email");
  if (email !== "" && (email.length > EMAIL_MAX || !EMAIL.test(email))) errors.email = "Enter a valid email address, or leave it empty.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { kind: kind as FeedbackKind, toolSlug: tool || null, message, email: email || null },
  };
}

/** True when the hidden honeypot field was filled in. */
export function isBot(form: FormData): boolean {
  return field(form, HONEYPOT_FIELD) !== "";
}

/**
 * A keyed hash of the sender's IP. The key mixes a secret with the UTC date,
 * so the hash can't be reversed without the secret and can't link a sender
 * across days. The raw IP is never stored.
 */
export async function hashIp(ip: string, secret: string, now: Date): Promise<string> {
  const day = now.toISOString().slice(0, 10);
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(`${secret}:${day}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(ip));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Whether a sender with these recent counts may send another. */
export function withinRateLimit(lastHour: number, lastDay: number): boolean {
  return lastHour < LIMIT_PER_HOUR && lastDay < LIMIT_PER_DAY;
}

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Checks a Turnstile token with Cloudflare. Any failure, including a network error, is a no. */
export async function verifyTurnstile(
  token: string,
  secret: string,
  ip: string | null,
  fetchFn: typeof fetch = fetch,
): Promise<boolean> {
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetchFn(SITEVERIFY, { method: "POST", body });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: unknown };
    return data.success === true;
  } catch {
    return false;
  }
}

/** The reference shown to the sender. */
export function feedbackRef(id: number): string {
  return `F-${String(id).padStart(4, "0")}`;
}
