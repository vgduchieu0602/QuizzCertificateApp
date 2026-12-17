import { defineConfig } from "@playwright/test";
export default defineConfig({
  webServer: {
    command:
      "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3133",
    url: "http://127.0.0.1:3133",
    reuseExistingServer: true,
  },
  timeout: 80000,
  use: {
    channel: "chrome",
    viewport: { width: 1366, height: 890 },
    screenshot: "only-on-failure",
  },
  outputDir: ".quizlab/results",
});
