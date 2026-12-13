import path from "node:path";

/**
 * Directory that holds the user registry and the per-user progress snapshots.
 * It lives outside the repository by default only when DATA_DIR is set, which
 * is recommended in production because `deploy.sh` syncs the working tree.
 */
export function dataDir(): string {
  return process.env.DATA_DIR ?? path.join(process.cwd(), ".data");
}
