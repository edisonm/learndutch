import { serwist } from "@serwist/next/config";

/**
 * Builds the service worker from the static export in `out/` rather than from
 * the Next.js server output, so the precached URLs match what Apache serves
 * (`/chat/` rather than `/chat`, plus the hashed assets).
 */
export default serwist({
  swSrc: "src/sw.ts",
  swDest: "public/sw.js",
  precachePrerendered: false,
  globDirectory: ".",
  globPatterns: ["out/**/*.{html,js,css,png,svg,ico,webmanifest,json}"],
  dontCacheBustURLsMatching: /^\/_next\/static\//,
  globIgnores: [
    "out/api/**",
    "out/login/**",
    "out/404.html",
    "out/404/**",
    "out/_not-found/**",
    "out/sw.js",
    "out/sw.js.map",
  ],
  manifestTransforms: [
    (entries) => {
      const manifest = [];
      for (const entry of entries) {
        let url = entry.url;
        if (!url.startsWith("out/")) continue;
        url = `/${url.slice("out/".length)}`;
        if (url === "/index.html") {
          url = "/";
        } else if (url.endsWith("/index.html")) {
          url = url.slice(0, -"index.html".length);
        } else if (url.endsWith(".html")) {
          // Flat HTML files (404 etc.) are excluded from precache.
          continue;
        }
        manifest.push({ ...entry, url });
      }
      return { manifest, warnings: [] };
    },
  ],
});
