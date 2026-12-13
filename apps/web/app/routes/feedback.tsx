import { FEEDBACK_KINDS } from "@philosophy-tools/db";
import { Button, cn, Input } from "@philosophy-tools/ui";
import { env } from "cloudflare:workers";
import { Form, Link, useActionData, useNavigation } from "react-router";

import { TurnstileWidget } from "~/components/turnstile-widget";
import { EMAIL_MAX, HONEYPOT_FIELD, KIND_LABELS, MESSAGE_MAX, MESSAGE_MIN, turnstileKeys } from "~/lib/feedback";
import { type FeedbackActionData, submitFeedback } from "~/lib/feedback.server";
import { pageMeta } from "~/lib/site";
import { getTool, tools } from "~/tools/registry";
import type { Route } from "./+types/feedback";

export function meta(_: Route.MetaArgs) {
  return pageMeta({
    title: "Feedback",
    description: "Report a bug, suggest a correction or share an idea for Philosophy Tools.",
    path: "/feedback",
  });
}

export function loader({ request }: Route.LoaderArgs) {
  const tool = new URL(request.url).searchParams.get("tool");
  return {
    siteKey: turnstileKeys(__SENTRY_ENVIRONMENT__, undefined).siteKey,
    tools: tools.map(({ slug, title }) => ({ slug, title })),
    tool: tool && getTool(tool) ? tool : "",
  };
}

export async function action({ request }: Route.ActionArgs) {
  return submitFeedback(request, env);
}

const label = "block font-sans text-[15px] font-semibold";
const hint = "mt-1 font-sans text-sm text-muted-foreground";
const errorText = "mt-1 font-sans text-sm text-destructive";
const control = "min-h-11 w-full rounded-md border border-input bg-background px-3 font-sans text-[15px] text-foreground aria-invalid:border-destructive";

export default function Feedback({ loaderData }: Route.ComponentProps) {
  const result = useActionData<FeedbackActionData>();
  const submitting = useNavigation().state === "submitting";

  if (result?.sent) {
    return (
      <div className="rise max-w-prose" data-testid="feedback-sent">
        <h1 className="text-4xl leading-tight font-bold tracking-[-0.01em]">Thank you</h1>
        <p className="mt-4 text-[1.08rem]">
          Your feedback has arrived{result.ref && (
            <>
              {" "}as <strong data-testid="feedback-ref">{result.ref}</strong>
            </>
          )}
          . Every message is read, and we'll be in touch if you left an email and we act on it.
        </p>
        <p className="mt-6 font-sans">
          <Link to="/" className="prose-link">
            Back to the tools
          </Link>
        </p>
      </div>
    );
  }

  const errors = result?.errors ?? {};
  return (
    <div className="rise max-w-prose">
      <h1 className="text-4xl leading-tight font-bold tracking-[-0.01em]">Feedback</h1>
      <p className="mt-3 text-muted-foreground">
        Found a bug, spotted a mistake in the philosophy, or have an idea for a tool? Tell us here. No account needed.
      </p>

      <Form method="post" className="mt-8 space-y-6" aria-describedby={result?.formError ? "form-error" : undefined}>
        <div>
          <label htmlFor="kind" className={label}>
            What is it about?
          </label>
          <select
            id="kind"
            name="kind"
            required
            defaultValue=""
            aria-invalid={!!errors.kind || undefined}
            aria-describedby={errors.kind ? "kind-error" : undefined}
            className={cn(control, "mt-2 bg-card")}
          >
            <option value="" disabled>
              Choose one
            </option>
            {FEEDBACK_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
              </option>
            ))}
          </select>
          {errors.kind && <p id="kind-error" className={errorText}>{errors.kind}</p>}
        </div>

        <div>
          <label htmlFor="tool" className={label}>
            Which tool?
          </label>
          <select
            id="tool"
            name="tool"
            defaultValue={loaderData.tool}
            aria-invalid={!!errors.tool || undefined}
            aria-describedby={errors.tool ? "tool-error" : undefined}
            className={cn(control, "mt-2 bg-card")}
          >
            <option value="">The site in general</option>
            {loaderData.tools.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.title}
              </option>
            ))}
          </select>
          {errors.tool && <p id="tool-error" className={errorText}>{errors.tool}</p>}
        </div>

        <div>
          <label htmlFor="message" className={label}>
            Your feedback
          </label>
          <textarea
            id="message"
            name="message"
            required
            minLength={MESSAGE_MIN}
            maxLength={MESSAGE_MAX}
            rows={8}
            aria-invalid={!!errors.message || undefined}
            aria-describedby={errors.message ? "message-hint message-error" : "message-hint"}
            className={cn(control, "mt-2 py-2 leading-relaxed")}
          />
          <p id="message-hint" className={hint}>
            For a bug, say what you did and what happened. For a correction, a source helps.
          </p>
          {errors.message && <p id="message-error" className={errorText}>{errors.message}</p>}
        </div>

        <div>
          <label htmlFor="email" className={label}>
            Email <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={EMAIL_MAX}
            aria-invalid={!!errors.email || undefined}
            aria-describedby={errors.email ? "email-hint email-error" : "email-hint"}
            className="mt-2 font-sans text-[15px]"
          />
          <p id="email-hint" className={hint}>
            Only if you'd like to hear back. It is never shown publicly.
          </p>
          {errors.email && <p id="email-error" className={errorText}>{errors.email}</p>}
        </div>

        {/* A field people never see; bots that fill it are ignored. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={HONEYPOT_FIELD}>Leave this empty</label>
          <input id={HONEYPOT_FIELD} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <TurnstileWidget siteKey={loaderData.siteKey} resetKey={result} />

        {result?.formError && (
          <p id="form-error" role="alert" className="font-sans text-[15px] text-destructive">
            {result.formError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={submitting}>
            {submitting ? "Sending…" : "Send feedback"}
          </Button>
        </div>

        <p className="font-sans text-sm text-muted-foreground" data-testid="feedback-privacy">
          Feedback is read by a person with help from AI. A summary, never your email, may be posted publicly on
          GitHub. Your email is used only to reply about this feedback and is deleted afterwards, or after 180 days.
        </p>
      </Form>
    </div>
  );
}
