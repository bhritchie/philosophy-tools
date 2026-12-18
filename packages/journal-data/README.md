# Journal data

Evidence about what each journal in the submission tracker's directory actually
publishes, refreshed by the `journal-data` GitHub Action (on demand, and
quarterly). The Action opens a PR; nothing here affects the site until a later
change reads it.

- `data/sources.json`: each journal's OpenAlex source. Matches are made by exact
  name; a journal that doesn't match is `null`. To fix one by hand, set
  `{ "id": "S…", "name": "…", "manual": true }` and the Action keeps it.
- `data/openalex.json`: per journal, articles in the window (default five years),
  how many have OpenAlex topics and abstracts, and the most common OpenAlex
  primary topics. From OpenAlex, CC0.
- `data/profiles.json`: per journal, a profile Claude wrote from those titles and
  abstracts: kind (general, area, specialist), rough share of articles per
  area, topics, recurring figures, periods and a short scope note. Only written
  when the `ANTHROPIC_API_KEY` secret is set. These are model judgements from
  real evidence: review them in the PR.

Titles and abstracts pass between the two steps in `.cache/` and are never
committed.

Run locally (needs network access to api.openalex.org):

    ONLY=mind,nous pnpm --filter @philosophy-tools/journal-data run openalex
    ANTHROPIC_API_KEY=… ONLY=mind,nous pnpm --filter @philosophy-tools/journal-data run profiles

Optional: the `OPENALEX_MAILTO` repository variable puts the Action in
OpenAlex's polite pool.
