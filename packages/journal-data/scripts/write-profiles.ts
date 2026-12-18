/**
 * Has Claude write a profile of each journal from what it published (the
 * titles and abstracts fetch-openalex.ts left in .cache), and records them
 * in data/profiles.json. Needs ANTHROPIC_API_KEY. Journals with fewer than
 * MIN_ARTICLES (default 20) articles are skipped as too thin to judge.
 */
import { join } from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { JOURNALS } from "@philosophy-tools/engine-submission-tracker";
import type { TopicCount } from "../src/openalex";
import { PROFILE_SCHEMA, SYSTEM_PROMPT, checkProfile, profilePrompt } from "../src/profile";
import { CACHE, DATA, readJson, selected, summary, today, writeJson } from "./common";

const MODEL = "claude-opus-5-5";
/** Abstracts sent per journal: enough to show its range without sending all of them. */
const ABSTRACTS = 40;
const minArticles = Number(process.env.MIN_ARTICLES ?? 20);

interface Counts {
  name: string;
  articles?: number;
  topics?: TopicCount[];
}

const client = new Anthropic();
const counts = await readJson<{ journals: Record<string, Counts> }>(join(DATA, "openalex.json"), { journals: {} });
const path = join(DATA, "profiles.json");
const previous = await readJson<{ journals?: Record<string, unknown> }>(path, {});
const out: Record<string, unknown> = {};
const skipped: string[] = [];
const failed: string[] = [];

for (const journal of selected(JOURNALS)) {
  const c = counts.journals[journal.id];
  const works = await readJson<{ from: string; to: string; titles: string[]; abstracts: string[] } | null>(
    join(CACHE, `${journal.id}.json`),
    null,
  );
  if (!c?.articles || !works || c.articles < minArticles) {
    skipped.push(journal.name);
    continue;
  }
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: PROFILE_SCHEMA } },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: profilePrompt({
            name: journal.name,
            from: works.from,
            to: works.to,
            articles: c.articles,
            topics: c.topics ?? [],
            titles: works.titles,
            abstracts: works.abstracts.slice(0, ABSTRACTS),
          }),
        },
      ],
    });
    if (response.stop_reason === "refusal") throw new Error("declined");
    if (response.stop_reason === "max_tokens") throw new Error("ran out of tokens");
    const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    out[journal.id] = {
      name: journal.name,
      ...checkProfile(JSON.parse(text)),
      basedOn: { articles: c.articles, from: works.from, to: works.to, model: response.model, on: today() },
    };
    console.log(`${journal.name}: done`);
  } catch (e) {
    failed.push(`${journal.name} (${e instanceof Error ? e.message : String(e)})`);
  }
}

await writeJson(path, {
  note: "Written by Claude from each journal's recent OpenAlex titles and abstracts. Review before relying on them.",
  journals: { ...previous.journals, ...out },
});
await summary(
  [
    `### Profiles: ${Object.keys(out).length} written`,
    skipped.length ? `\n**Skipped** (fewer than ${minArticles} articles or not found): ${skipped.join("; ")}` : "",
    failed.length ? `\n**Failed**: ${failed.join("; ")}` : "",
  ].join("\n"),
);
if (failed.length && Object.keys(out).length === 0) process.exit(1);
