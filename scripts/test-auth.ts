// Checks for the account, session and per-user state logic.
//
//   DATA_DIR=/tmp/learndutch-check npx tsx scripts/test-auth.ts
//
// Uses a throwaway DATA_DIR so it never touches real accounts.
import { rm } from "node:fs/promises";
import {
  authenticateLocal,
  createUser,
  deleteUser,
  findUserById,
  listUsers,
  setUserActive,
  setUserPasswordHash,
  revokeUserSessions,
} from "../src/lib/server/users";
import { createSessionToken, verifySessionToken } from "../src/lib/session";
import { getState, putState, deleteState } from "../src/lib/server/state-store";
import { emptySnapshot } from "../src/lib/snapshot";
import { hashPassword } from "./hash";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) console.log(`ok   ${name}`);
  else {
    failures++;
    console.log(`FAIL ${name} ${detail}`);
  }
}

async function main() {
  const dir = process.env.DATA_DIR!;
  await rm(dir, { recursive: true, force: true });

  // --- seeding from legacy env ---
  process.env.AUTH_USER = "edison";
  process.env.AUTH_PASSWORD_HASH = hashPassword("legacy-pass");
  const seeded = await listUsers();
  check("seeds one admin from AUTH_USER", seeded.length === 1 && seeded[0].id === "edison" && seeded[0].role === "admin");

  // --- local auth ---
  const good = await authenticateLocal("edison", "legacy-pass");
  check("authenticate correct password", good.ok);
  const wrong = await authenticateLocal("edison", "nope");
  check("reject wrong password", !wrong.ok);
  const unknown = await authenticateLocal("ghost", "legacy-pass");
  check("reject unknown user", !unknown.ok);
  const caseInsensitive = await authenticateLocal("EDISON", "legacy-pass");
  check("username lookup is case-insensitive", caseInsensitive.ok);

  // --- disabled account ---
  await setUserActive("edison", false);
  const disabled = await authenticateLocal("edison", "legacy-pass");
  check("disabled account cannot log in", !disabled.ok && disabled.reason === "inactive");
  await setUserActive("edison", true);

  // --- session token round trip ---
  const secret = "test-secret-value";
  const token = await createSessionToken("edison", 1, secret);
  const session = await verifySessionToken(token, secret);
  check("session verifies", session?.u === "edison" && session.sv === 1);
  check("session rejects wrong secret", (await verifySessionToken(token, "other")) === null);
  check("session rejects tampering", (await verifySessionToken(token.replace(/.$/, "A"), secret)) === null);

  // --- session versioning (revocation) ---
  const before = (await findUserById("edison"))!.sessionVersion;
  const revoked = await revokeUserSessions("edison");
  check("revoke bumps sessionVersion", revoked.sessionVersion === before + 1);
  const stale = await verifySessionToken(token, secret);
  const current = (await findUserById("edison"))!;
  check("stale session no longer matches user", stale !== null && stale.sv !== current.sessionVersion);

  // --- password change invalidates sessions ---
  await setUserPasswordHash("edison", hashPassword("new-pass"));
  const afterChange = (await findUserById("edison"))!;
  check("password change bumps sessionVersion", afterChange.sessionVersion === current.sessionVersion + 1);
  check("new password works", (await authenticateLocal("edison", "new-pass")).ok);
  check("old password fails", !(await authenticateLocal("edison", "legacy-pass")).ok);

  // --- per-user state isolation ---
  const alice = await createUser({ username: "alice", passwordHash: hashPassword("alice-pass") });
  const bob = await createUser({ username: "bob", passwordHash: hashPassword("bob-pass") });
  check("created users get distinct ids", alice.id !== bob.id);
  const snapshot = emptySnapshot();
  snapshot.activity = [{ date: "2026-01-01", count: 7 }];
  await putState(alice.id, 0, snapshot);
  const aliceState = await getState(alice.id);
  const bobState = await getState(bob.id);
  check("alice state is stored", aliceState.rev === 1 && aliceState.data.activity[0]?.count === 7);
  check("bob state is empty", bobState.rev === 0 && bobState.data.activity.length === 0);

  // --- conflict detection ---
  const conflict = await putState(alice.id, 0, snapshot);
  check("stale baseRev conflicts", !conflict.ok && conflict.state.rev === 1);
  const accepted = await putState(alice.id, 1, snapshot);
  check("current baseRev accepted", accepted.ok && accepted.rev === 2);

  // --- filename safety ---
  const weird = await createUser({ username: "../../etc/passwd", passwordHash: hashPassword("x") });
  check("path traversal username is slugged", !weird.id.includes("/") && !weird.id.startsWith("."), weird.id);
  const unicode = await createUser({ username: "josé", passwordHash: hashPassword("x") });
  const unicode2 = await createUser({ username: "jos_e", passwordHash: hashPassword("x") });
  check("unicode and underscore users get distinct ids", unicode.id !== unicode2.id, `${unicode.id} / ${unicode2.id}`);

  // --- delete user and data ---
  await deleteState(alice.id);
  check("deleteState removes progress", (await getState(alice.id)).rev === 0);
  await deleteUser(bob.id);
  check("deleteUser removes account", (await findUserById(bob.id)) === null);
  let duplicateRejected = false;
  try {
    await createUser({ username: "ALICE" });
  } catch {
    duplicateRejected = true;
  }
  check("duplicate username rejected", duplicateRejected);

  console.log(failures === 0 ? "\nall checks passed" : `\n${failures} check(s) failed`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
