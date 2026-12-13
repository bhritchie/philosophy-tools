import { Link } from "react-router";
import { SectionTitle, TextPage } from "~/components/text-page";
import { pageMeta } from "~/lib/site";
import type { Route } from "./+types/privacy";

export function meta(_: Route.MetaArgs) {
  return pageMeta({
    title: "Privacy",
    description: "What Philosophy Tools collects, why, and for how long.",
    path: "/privacy",
  });
}

/** Change this whenever the policy changes. */
export const PRIVACY_UPDATED = "13 December 2026";

const list = "list-disc space-y-2 pl-6";

export default function Privacy() {
  return (
    <TextPage
      title="Privacy"
      lead="The short version: no accounts, no cookies, no ads, no tracking across sites. The tools run in your browser and what you make in them stays there."
    >
      <p className="font-sans text-sm text-muted-foreground" data-testid="privacy-updated">
        Last updated {PRIVACY_UPDATED}
      </p>

      <SectionTitle id="browser">What stays in your browser</SectionTitle>
      <p>
        The tools do their work on your own device. Some remember things for you in your browser’s local storage,
        such as which tools you have starred. That data never leaves your device, and clearing your browser’s site
        data removes it.
      </p>
      <p>
        Share links carry your work after the <code>#</code> in the link. Browsers don’t send that part of a link
        to the site, so we never see what a share link contains.
      </p>

      <SectionTitle id="collected">What we collect</SectionTitle>
      <ul className={list}>
        <li>
          <strong>Visit counts.</strong> Cloudflare Web Analytics counts page views and loading speed: the page’s
          path, the referring site, and your browser, operating system and country. It uses no cookies or local
          storage and doesn’t fingerprint visitors.
        </li>
        <li>
          <strong>Error reports.</strong> When something breaks, and for a sample of page loads, a report goes to
          Sentry: the page’s path (never the part after <code>?</code> or <code>#</code>), your browser and
          operating system, and technical details of the error or the page’s speed. Reports carry no user
          information, cookies or anything you typed.
        </li>
        <li>
          <strong>Feedback you send.</strong> If you use the{" "}
          <Link to="/feedback" className="prose-link">
            feedback form
          </Link>
          , we keep what you write, which tool it is about, your browser’s user-agent string, and the email
          address if you give one. To limit abuse we also keep a scrambled code derived from your IP address, which
          changes every day and can’t be turned back into the address. Your email is used only to reply to you,
          is never published, and is deleted once used or after 180 days, whichever comes first.
        </li>
        <li>
          <strong>Hosting.</strong> Cloudflare serves the site, so like any web host it handles your IP address
          and request details, and keeps short-lived logs to run the service.
        </li>
      </ul>

      <SectionTitle id="feedback">What happens to feedback</SectionTitle>
      <p>
        Feedback is read and sorted with the help of an AI assistant. Bugs, corrections and ideas we act on may
        become public issues in the site’s GitHub repository, written as our own summary. We don’t publish your
        name or email, and we quote your words only when the exact wording matters, such as a misquoted passage,
        with anything personal removed.
      </p>

      <SectionTitle id="services">Services we use</SectionTitle>
      <p>
        Cloudflare (hosting, analytics, and the Turnstile check on the feedback form, which tells people from
        bots), Sentry (error reports), and GitHub (code and public issues). Each handles data under its own
        privacy policy. We don’t sell data, share it with advertisers, or use it for anything beyond running and
        improving the site.
      </p>

      <SectionTitle id="rights">Your choices</SectionTitle>
      <p>
        You can use every tool without sending feedback, and content blockers that stop analytics or error
        reports won’t break anything. To ask what we hold about you, or to have feedback you sent deleted,{" "}
        <Link to="/feedback" className="prose-link">
          send a note through the feedback form
        </Link>{" "}
        with the reference you were given (it looks like F-0042).
      </p>

      <SectionTitle id="changes">Changes</SectionTitle>
      <p>
        If accounts or saved work arrive, this page will change before they do, and the date above will say when.
      </p>
    </TextPage>
  );
}
