import type { NextConfig } from "next";

// Адрес сервера из папки backend. При публикации задаётся переменной API_URL.
const API_URL = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  // Браузер обращается только к сайту, а сайт пересылает запросы серверу. Поэтому cookie входа общая.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
  experimental: {
    agentFeedback: true,
    // AI иногда отвечает до 50 секунд: сервер пробует несколько моделей подряд.
    proxyTimeout: 60_000,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
