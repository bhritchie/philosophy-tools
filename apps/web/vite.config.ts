import { reactRouter } from "@react-router/dev/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tailwindcss(),
    reactRouter(),
  ],
  define: {
    // Release identifier: APP_VERSION or the commit SHA in CI, "dev" locally.
    __APP_VERSION__: JSON.stringify(process.env.APP_VERSION ?? process.env.GITHUB_SHA ?? "dev"),
  },
  resolve: {
    tsconfigPaths: true,
  },
});
