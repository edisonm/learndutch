import { serwist } from "@serwist/next/config";

export default serwist({
  swSrc: "src/sw.ts",
  swDest: "public/sw.js",
  // /login redirects to / when a session exists, and the app routes redirect
  // to /login when it does not. Never precache the login page.
  globIgnores: [".next/server/app/login.html"],
});
