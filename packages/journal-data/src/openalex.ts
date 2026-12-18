/**
 * Pure helpers for pulling journal evidence from OpenAlex (https://openalex.org,
 * CC0). No I/O here: the scripts fetch, these functions build URLs and digest
 * the responses, so they can be tested against fixtures.
 */

export const OPENALEX = "https://api.openalex.org";

/** The fields of an OpenAlex source we use. */
export interface OpenAlexSource {
  id: string;
  display_name: string;
  issn_l?: string | null;
  works_count?: number;
  type?: string | null;
}

export interface OpenAlexTopic {
  id: string;
  display_name: string;
  subfield?: { display_name: string } | null;
}

/** The fields of an OpenAlex work we use. */
export interface OpenAlexWork {
  id: string;
  title?: string | null;
  publication_year?: number | null;
  primary_topic?: OpenAlexTopic | null;
  abstract_inverted_index?: Record<string, number[]> | null;
}

/** Optional contact for OpenAlex's polite pool, from the OPENALEX_MAILTO variable. */
function withMailto(url: URL, mailto?: string): string {
  if (mailto) url.searchParams.set("mailto", mailto);
  return url.toString();
}

export function sourceSearchUrl(name: string, mailto?: string): string {
  const url = new URL("/sources", OPENALEX);
  url.searchParams.set("search", name);
  url.searchParams.set("per-page", "10");
  return withMailto(url, mailto);
}

export function sourceUrl(id: string, mailto?: string): string {
  return withMailto(new URL(`/sources/${shortId(id)}`, OPENALEX), mailto);
}

/** One page of a journal's articles since a date, newest first, with only the fields we read. */
export function worksUrl(sourceId: string, from: string, cursor: string, mailto?: string): string {
  const url = new URL("/works", OPENALEX);
  url.searchParams.set(
    "filter",
    `primary_location.source.id:${shortId(sourceId)},from_publication_date:${from},type:article`,
  );
  url.searchParams.set("select", "id,title,publication_year,primary_topic,abstract_inverted_index");
  url.searchParams.set("sort", "publication_date:desc");
  url.searchParams.set("per-page", "200");
  url.searchParams.set("cursor", cursor);
  return withMailto(url, mailto);
}

/** "https://openalex.org/S123" → "S123". */
export function shortId(id: string): string {
  return id.replace(/^https?:\/\/openalex\.org\//, "");
}

/** For comparing journal names: case, accents, "&", a leading "The" and punctuation ignored. */
export function normaliseName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the /, "");
}

/**
 * The search result that is this journal: the one whose name matches exactly
 * (after normalising), preferring journals and then the most works. Null when
 * none matches, so that a near miss is never taken on trust; those go in the
 * overrides by hand.
 */
export function pickSource(name: string, results: readonly OpenAlexSource[]): OpenAlexSource | null {
  const want = normaliseName(name);
  const same = results.filter((r) => normaliseName(r.display_name) === want);
  if (same.length === 0) return null;
  return [...same].sort(
    (a, b) =>
      Number(b.type === "journal") - Number(a.type === "journal") || (b.works_count ?? 0) - (a.works_count ?? 0),
  )[0]!;
}

/** OpenAlex stores abstracts as word → positions; this puts the words back in order. */
export function abstractText(index: Record<string, number[]> | null | undefined): string {
  if (!index) return "";
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) for (const p of positions) words[p] = word;
  return words.filter((w) => w !== undefined).join(" ");
}

export interface TopicCount {
  topic: string;
  subfield: string;
  count: number;
}

/** What a journal published: how many articles, which OpenAlex topics, and their titles. */
export interface WorksSummary {
  articles: number;
  /** How many of them OpenAlex gave a topic. */
  withTopic: number;
  /** How many have an abstract in OpenAlex. */
  withAbstract: number;
  /** Primary topics, most common first (ties by name). */
  topics: TopicCount[];
  /** Titles, newest first. */
  titles: string[];
}

export function summariseWorks(works: readonly OpenAlexWork[]): WorksSummary {
  const counts = new Map<string, TopicCount>();
  let withTopic = 0;
  let withAbstract = 0;
  const titles: string[] = [];
  for (const w of works) {
    const title = w.title?.replace(/\s+/g, " ").trim();
    if (title) titles.push(title);
    if (w.abstract_inverted_index && Object.keys(w.abstract_inverted_index).length > 0) withAbstract++;
    const t = w.primary_topic;
    if (!t) continue;
    withTopic++;
    const entry = counts.get(t.id) ?? { topic: t.display_name, subfield: t.subfield?.display_name ?? "", count: 0 };
    entry.count++;
    counts.set(t.id, entry);
  }
  const topics = [...counts.values()].sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic, "en"));
  return { articles: works.length, withTopic, withAbstract, topics, titles };
}

/** The date `years` years before `today` (YYYY-MM-DD), for the article window. */
export function yearsBefore(today: string, years: number): string {
  const [y, m, d] = today.split("-");
  return `${Number(y) - years}-${m}-${d}`;
}
