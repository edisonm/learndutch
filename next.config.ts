import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  // The production build is a static export served by Apache. During local
  // development we keep the Next dev server and proxy /api/* to the PHP API
  // (see `npm run dev:api`).
  ...(isDev
    ? {
        async rewrites() {
          return [
            {
              source: "/api/:path*",
              destination: "http://127.0.0.1:8081/api/:path*",
            },
          ];
        },
      }
    : { output: "export" as const }),
  trailingSlash: true,
};

export default nextConfig;
