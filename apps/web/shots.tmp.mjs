import { chromium, devices } from "playwright";
const base = "http://localhost:4173";
const out = "/mnt/project-files/godel/";
const b = await chromium.launch();
async function shot(name, url, opts, act) {
  const ctx = await b.newContext(opts);
  const p = await ctx.newPage();
  await p.goto(base + url);
  await p.waitForTimeout(600);
  if (act) await act(p);
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + name + ".png", fullPage: true });
  await ctx.close();
}
const desk = (scheme) => ({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, colorScheme: scheme });
await shot("encode-light", "/godel#encode", desk("light"), async (p) => { await p.getByTestId("gd-coding").selectOption("godel-1931"); });
await shot("encode-dark", "/godel#encode", desk("dark"));
await shot("decode-light", "/godel#decode", desk("light"));
await shot("proofs-light", "/godel#proofs", desk("light"));
await shot("diagonal-light", "/godel#diagonal", desk("light"), async (p) => { await p.getByTestId("gd-diagonal-coding").selectOption("two-digit"); await p.getByRole("button", { name: "Show all steps" }).click(); });
await shot("diagonal-dark", "/godel#diagonal", desk("dark"), async (p) => { await p.getByRole("button", { name: "Show all steps" }).click(); });
await shot("learn-light", "/godel", desk("light"));
await shot("phone-diagonal", "/godel#diagonal", { ...devices["Pixel 7"] }, async (p) => { await p.getByRole("button", { name: "Show all steps" }).click(); });
await b.close();
