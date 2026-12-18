/**
 * For each built-in journal: find it in OpenAlex, pull its articles from the
 * last few years, and record how many there were and their OpenAlex topics
 * (data/openalex.json, committed). Titles and abstracts go to .cache for the
 * profile step and are not committed.
 *
 * Env: OPENALEX_MAILTO (optional contact for OpenAlex's polite pool),
 * YEARS (default 5), MAX_WORKS per journal (default 1000), ONLY (ids).
 */
import { join } from "node:path";
import { JOURNALS } from "@philosophy-tools/engine-submission-tracker";
import {
  type OpenAlexSource,
  type OpenAlexWork,
  abstractText,
  pickSource,
  shortId,
  sourceSearchUrl,
  summariseWorks,
  worksUrl,
  yearsBefore,
} from "../src/openalex";
import { CACHE, DATA, readJson, selected, summary, today, writeJson } from "./common";

const mailto = process.env.OPENALEX_MAILTO || undefined;
const years = Number(process.env.YEARS ?? 5);
const maxWorks = Number(process.env.MAX_WORKS ?? 1000);

/** A journal's OpenAlex source. `manual` marks a match set by hand, which a run never replaces. */
interface SourceMatch {
  id: string;
  name: string;
  manual?: boolean;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson<T>(url: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": "philosophy-tools journal-data" } });
    if (res.ok) return (await res.json()) as T;
    if ((res.status === 429 || res.status >= 500) && attempt < 5) {
      await sleep(1000 * 2 ** attempt);
      continue;
    }
    throw new Error(`${res.status} ${res.statusText} for ${url}`);
  }
}

const sourcesPath = join(DATA, "sources.json");
const sources = await readJson<Record<string, SourceMatch | null>>(sourcesPath, {});
const to = today();
const from = yearsBefore(to, years);
const out: Record<string, unknown> = {};
const unmatched: string[] = [];
const thin: string[] = [];

for (const journal of selected(JOURNALS)) {
  let match = sources[journal.id];
  if (!match?.manual) {
    const found = await getJson<{ results: OpenAlexSource[] }>(sourceSearchUrl(journal.name, mailto));
    const pick = pickSource(journal.name, found.results);
    match = pick ? { id: shortId(pick.id), name: pick.display_name } : null;
    sources[journal.id] = match;
  }
  if (!match) {
    unmatched.push(journal.name);
    out[journal.id] = { name: journal.name, source: null };
    continue;
  }
  const works: OpenAlexWork[] = [];
  let cursor: string | null = "*";
  while (cursor && works.length < maxWorks) {
    const page: { results: OpenAlexWork[]; meta: { next_cursor: string | null } } = await getJson(
      worksUrl(match.id, from, cursor, mailto),
    );
    works.push(...page.results);
    cursor = page.results.length ? page.meta.next_cursor : null;
    await sleep(150);
  }
  const s = summariseWorks(works.slice(0, maxWorks));
  if (s.articles < 20) thin.push(`${journal.name} (${s.articles})`);
  out[journal.id] = {
    name: journal.name,
    source: { id: match.id, name: match.name },
    articles: s.articles,
    withTopic: s.withTopic,
    withAbstract: s.withAbstract,
    topics: s.topics.slice(0, 15),
  };
  await writeJson(join(CACHE, `${journal.id}.json`), {
    from,
    to,
    titles: s.titles,
    abstracts: works.map((w) => abstractText(w.abstract_inverted_index)).filter(Boolean),
  });
  console.log(`${journal.name}: ${s.articles} articles`);
}

await writeJson(sourcesPath, sources);
const previous = await readJson<{ journals?: Record<string, unknown> }>(join(DATA, "openalex.json"), {});
await writeJson(join(DATA, "openalex.json"), {
  source: "OpenAlex (CC0), https://openalex.org",
  from,
  to,
  journals: { ...previous.journals, ...out },
});

const done = Object.keys(out).length;
await summary(
  [
    `### OpenAlex: ${done - unmatched.length} of ${done} journals matched, articles since ${from}`,
    unmatched.length ? `\n**Not found** (set a manual match in data/sources.json): ${unmatched.join("; ")}` : "",
    thin.length ? `\n**Fewer than 20 articles** (check the match): ${thin.join("; ")}` : "",
  ].join("\n"),
);
