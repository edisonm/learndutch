import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { verifyPassword } from "@/lib/password";
import { dataDir } from "./data-dir";

export const USERS_VERSION = 1;

export type Role = "admin" | "member";

export type UserRecord = {
  /** Stable internal id. Also the filename stem for the user's state file. */
  id: string;
  username: string;
  displayName: string;
  role: Role;
  active: boolean;
  /** Bumped to invalidate every existing session for this user. */
  sessionVersion: number;
  /** scrypt hash for local mode and the break-glass admin. Null in pure LDAP mode. */
  passwordHash: string | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
};

type UsersFile = {
  version: number;
  users: UserRecord[];
};

/** Filename-safe id. Usernames are lowercased and stripped to a small charset. */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    // A run of dots is never meaningful and could form "." or ".." path parts.
    .replace(/\.{2,}/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 64);
}

function usersFile(): string {
  return path.join(dataDir(), "users.json");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseUser(value: unknown): UserRecord | null {
  if (!isRecord(value)) return null;
  const { id, username, displayName, role, active, sessionVersion, passwordHash, createdAt, updatedAt } =
    value;
  if (typeof id !== "string" || !id) return null;
  if (typeof username !== "string" || !username) return null;
  return {
    id,
    username,
    displayName: typeof displayName === "string" && displayName ? displayName : username,
    role: role === "admin" ? "admin" : "member",
    active: active !== false,
    sessionVersion:
      typeof sessionVersion === "number" && Number.isInteger(sessionVersion) && sessionVersion >= 0
        ? sessionVersion
        : 1,
    passwordHash: typeof passwordHash === "string" && passwordHash ? passwordHash : null,
    createdAt: typeof createdAt === "string" ? createdAt : new Date(0).toISOString(),
    updatedAt: typeof updatedAt === "string" ? updatedAt : new Date(0).toISOString(),
    lastLoginAt: typeof value.lastLoginAt === "string" ? value.lastLoginAt : null,
  };
}

function parseUsers(raw: string): UserRecord[] {
  const parsed = JSON.parse(raw) as Partial<UsersFile>;
  if (!Array.isArray(parsed.users)) return [];
  return parsed.users.map(parseUser).filter((user): user is UserRecord => user !== null);
}

// Reads are cached and revalidated by mtime, because getSession() runs on
// every API request and must not hit the disk each time.
let cache: { mtimeMs: number; users: UserRecord[] } | null = null;

async function readUsers(): Promise<UserRecord[]> {
  const file = usersFile();
  let mtimeMs: number;
  try {
    mtimeMs = (await stat(file)).mtimeMs;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    cache = null;
    return seedUsers();
  }
  if (cache && cache.mtimeMs === mtimeMs) return cache.users;

  try {
    const users = parseUsers(await readFile(file, "utf8"));
    cache = { mtimeMs, users };
    return users;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return [];
  }
}

async function writeAtomic(users: UserRecord[]): Promise<void> {
  const file = usersFile();
  await mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  const payload: UsersFile = { version: USERS_VERSION, users };
  await writeFile(temp, JSON.stringify(payload, null, 2), { encoding: "utf8", mode: 0o600 });
  await rename(temp, file);
  cache = null;
}

let writeQueue: Promise<unknown> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

/**
 * Creates the first account from the legacy AUTH_USER/AUTH_PASSWORD_HASH pair
 * so an existing single-user install keeps working after the upgrade. The id
 * matches the old state filename, so existing progress is preserved.
 */
async function seedUsers(): Promise<UserRecord[]> {
  const username = process.env.AUTH_USER?.trim();
  const passwordHash = process.env.AUTH_PASSWORD_HASH?.trim();
  if (!username || !passwordHash) return [];

  const id = slugify(username) || "default";
  const now = new Date().toISOString();
  const user: UserRecord = {
    id,
    username,
    displayName: username,
    role: "admin",
    active: true,
    sessionVersion: 1,
    passwordHash,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: null,
  };
  await writeAtomic([user]);
  return [user];
}

export async function listUsers(): Promise<UserRecord[]> {
  return [...(await readUsers())].sort((a, b) => a.username.localeCompare(b.username));
}

export async function findUserById(id: string): Promise<UserRecord | null> {
  return (await readUsers()).find((user) => user.id === id) ?? null;
}

export async function findUserByUsername(username: string): Promise<UserRecord | null> {
  const needle = username.trim().toLowerCase();
  if (!needle) return null;
  return (await readUsers()).find((user) => user.username.toLowerCase() === needle) ?? null;
}

export type LocalAuthResult =
  | { ok: true; user: UserRecord }
  | { ok: false; reason: "invalid" | "inactive" };

/**
 * Checks a username/password pair against the local registry. Unknown users
 * still run a scrypt verification so the response time does not reveal which
 * usernames exist.
 */
export async function authenticateLocal(
  username: string,
  password: string,
): Promise<LocalAuthResult> {
  const user = await findUserByUsername(username);
  const hash = user?.passwordHash ?? process.env.AUTH_PASSWORD_HASH ?? null;

  let valid = false;
  if (hash) {
    try {
      valid = await verifyPassword(password, hash);
    } catch {
      valid = false;
    }
  }

  if (!user || !hash || !valid) return { ok: false, reason: "invalid" };
  if (!user.active) return { ok: false, reason: "inactive" };
  return { ok: true, user };
}

async function uniqueId(users: UserRecord[], username: string): Promise<string> {
  const base = slugify(username);
  if (!base) throw new Error("Username must contain at least one letter or digit.");
  let candidate = base;
  for (let suffix = 2; users.some((user) => user.id === candidate); suffix++) {
    candidate = `${base}-${suffix}`;
  }
  return candidate;
}

export type CreateUserInput = {
  username: string;
  passwordHash?: string | null;
  displayName?: string;
  role?: Role;
  id?: string;
};

export async function createUser(input: CreateUserInput): Promise<UserRecord> {
  return serialize(async () => {
    const users = await readUsers();
    const username = input.username.trim();
    if (!username) throw new Error("Username is required.");
    if (users.some((user) => user.username.toLowerCase() === username.toLowerCase())) {
      throw new Error(`User "${username}" already exists.`);
    }

    const now = new Date().toISOString();
    const user: UserRecord = {
      id: input.id ?? (await uniqueId(users, username)),
      username,
      displayName: input.displayName?.trim() || username,
      role: input.role ?? "member",
      active: true,
      sessionVersion: 1,
      passwordHash: input.passwordHash ?? null,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    };
    await writeAtomic([...users, user]);
    return user;
  });
}

async function updateUser(id: string, change: (user: UserRecord) => UserRecord): Promise<UserRecord> {
  return serialize(async () => {
    const users = await readUsers();
    const index = users.findIndex((user) => user.id === id);
    if (index === -1) throw new Error(`Unknown user id: ${id}`);

    const next = change(users[index]);
    const updated: UserRecord = { ...next, updatedAt: new Date().toISOString() };
    const copy = [...users];
    copy[index] = updated;
    await writeAtomic(copy);
    return updated;
  });
}

export async function setUserActive(id: string, active: boolean): Promise<UserRecord> {
  return updateUser(id, (user) => ({
    ...user,
    active,
    sessionVersion: user.sessionVersion + 1,
  }));
}

export async function setUserRole(id: string, role: Role): Promise<UserRecord> {
  return updateUser(id, (user) => ({ ...user, role }));
}

export async function setUserPasswordHash(id: string, passwordHash: string | null): Promise<UserRecord> {
  return updateUser(id, (user) => ({
    ...user,
    passwordHash,
    sessionVersion: user.sessionVersion + 1,
  }));
}

export async function revokeUserSessions(id: string): Promise<UserRecord> {
  return updateUser(id, (user) => ({ ...user, sessionVersion: user.sessionVersion + 1 }));
}

export async function recordLogin(id: string): Promise<void> {
  await updateUser(id, (user) => ({ ...user, lastLoginAt: new Date().toISOString() }));
}

export async function deleteUser(id: string): Promise<void> {
  await serialize(async () => {
    const users = await readUsers();
    const remaining = users.filter((user) => user.id !== id);
    if (remaining.length === users.length) throw new Error(`Unknown user id: ${id}`);
    await writeAtomic(remaining);
  });
}

/** Random id for provisioned (e.g. LDAP) accounts where no local id exists yet. */
export function newUserId(): string {
  return `u-${randomBytes(6).toString("hex")}`;
}
