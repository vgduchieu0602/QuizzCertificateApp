import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  outputFileTracingExcludes: { "/*": ["./.quizlab/**/*"] },
};
export default config;
