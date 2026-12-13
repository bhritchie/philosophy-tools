import base from "./playwright.config";
import { globSync } from "node:fs";
const exe = globSync("/opt/pw-browsers/chromium-*/chrome-linux64/chrome")[0];
export default { ...base, testDir: "/home/user/philosophy-tools/apps/web/e2e", use: { ...base.use, launchOptions: { executablePath: exe } } };
