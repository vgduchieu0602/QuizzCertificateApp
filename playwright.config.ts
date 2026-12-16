import { defineConfig } from "@playwright/test";
export default defineConfig({
  timeout: 80000,
  use: {
    channel: "chrome",
    viewport: { width: 1366, height: 890 },
    screenshot: "only-on-failure",
  },
  outputDir: ".quizlab/results",
});
