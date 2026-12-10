import { defineConfig } from "astro/config";

export default defineConfig({
  site: process.env.SITE_URL || "https://eduardocr90.github.io/",
  base: process.env.SITE_BASE || "/piloto-idiomas-restaurant",
  output: "static",
  trailingSlash: "always",
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
});
