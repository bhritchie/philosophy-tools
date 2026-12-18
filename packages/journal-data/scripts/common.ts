import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const DATA = join(ROOT, "data");
/** Titles and abstracts: passed between the two steps, never committed. */
export const CACHE = join(ROOT, ".cache", "works");

export async function readJson<T>(path: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw e;
  }
}

export async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
}

/** Journal ids to process: all, or those in ONLY (comma-separated) for a trial run. */
export function selected<T extends { id: string }>(items: readonly T[]): T[] {
  const only = process.env.ONLY?.split(",").map((s) => s.trim()).filter(Boolean);
  return only?.length ? items.filter((j) => only.includes(j.id)) : [...items];
}

export const today = () => new Date().toISOString().slice(0, 10);

/** Prints, and appends to the Actions run summary and the PR body file when those are set. */
export async function summary(markdown: string): Promise<void> {
  console.log(markdown);
  for (const file of [process.env.GITHUB_STEP_SUMMARY, process.env.PR_BODY]) {
    if (file) await writeFile(file, `${markdown}\n`, { flag: "a" });
  }
}
