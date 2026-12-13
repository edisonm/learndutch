#!/usr/bin/env node
// Manage app accounts without a UI.
//
//   node deploy/users.mjs list
//   node deploy/users.mjs add <username> [--name "Full Name"] [--role admin] [--password 'secret']
//   node deploy/users.mjs reset-password <username> [--password 'secret']
//   node deploy/users.mjs disable <username>
//   node deploy/users.mjs enable <username>
//   node deploy/users.mjs role <username> admin|member
//   node deploy/users.mjs revoke <username>          # log out everywhere
//   node deploy/users.mjs delete-data <username>     # wipe synced progress
//   node deploy/users.mjs delete <username>          # remove the account (asks first)
//
// Run it on the server (or locally against a DATA_DIR copy). It writes the same
// users.json the app reads; the app picks changes up on the next request.

import { randomBytes, scryptSync } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const USERS_VERSION = 1;

function dataDir() {
  return process.env.DATA_DIR ?? path.join(process.cwd(), ".data");
}

const usersFile = () => path.join(dataDir(), "users.json");
const stateFile = (id) => path.join(dataDir(), `state-${id.replace(/[^a-zA-Z0-9._-]/g, "_")}.json`);

function hashPassword(password) {
  const N = 16384;
  const r = 8;
  const p = 1;
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 32, { N, r, p, maxmem: 64 * 1024 * 1024 });
  return `scrypt:${N}:${r}:${p}:${salt.toString("base64")}:${hash.toString("base64")}`;
}

function slugify(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/\.{2,}/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 64);
}

async function readUsers() {
  try {
    const parsed = JSON.parse(await readFile(usersFile(), "utf8"));
    return Array.isArray(parsed.users) ? parsed.users : [];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeUsers(users) {
  await mkdir(dataDir(), { recursive: true });
  const file = usersFile();
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temp, JSON.stringify({ version: USERS_VERSION, users }, null, 2), {
    encoding: "utf8",
    mode: 0o600,
  });
  await rename(temp, file);
}

function find(users, username) {
  const needle = username.trim().toLowerCase();
  const user = users.find((u) => u.username.toLowerCase() === needle || u.id === username);
  if (!user) {
    console.error(`error: no user "${username}" (try: list)`);
    process.exit(1);
  }
  return user;
}

function parseFlags(args) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const value = args[i + 1];
      if (value === undefined || value.startsWith("--")) {
        flags[key] = true;
      } else {
        flags[key] = value;
        i++;
      }
    } else {
      positional.push(arg);
    }
  }
  return { flags, positional };
}

function passwordFrom(flags) {
  const value = flags.password ?? process.env.NEW_PASSWORD;
  if (typeof value !== "string" || !value) {
    console.error("error: pass --password '<password>' (or set NEW_PASSWORD)");
    process.exit(1);
  }
  if (value.length < 8) {
    console.error("error: password must be at least 8 characters");
    process.exit(1);
  }
  return value;
}

function describe(user) {
  const state = user.active ? "active  " : "disabled";
  const last = user.lastLoginAt ? user.lastLoginAt.slice(0, 16).replace("T", " ") : "never";
  return `${user.username.padEnd(20)} ${user.role.padEnd(7)} ${state}  last login: ${last}  id: ${user.id}`;
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const { flags, positional } = parseFlags(rest);
  const users = await readUsers();

  switch (command) {
    case "list": {
      if (users.length === 0) {
        console.log("No users yet. The app seeds one from AUTH_USER/AUTH_PASSWORD_HASH on first start.");
        return;
      }
      for (const user of users) console.log(describe(user));
      return;
    }

    case "add": {
      const username = positional[0];
      if (!username) {
        console.error("usage: users.mjs add <username> [--name 'Full Name'] [--role admin] [--password 'secret']");
        process.exit(1);
      }
      if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        console.error(`error: "${username}" already exists`);
        process.exit(1);
      }
      const base = slugify(username);
      if (!base) {
        console.error("error: username needs at least one letter or digit");
        process.exit(1);
      }
      let id = base;
      for (let suffix = 2; users.some((u) => u.id === id); suffix++) id = `${base}-${suffix}`;

      const now = new Date().toISOString();
      const user = {
        id,
        username,
        displayName: typeof flags.name === "string" ? flags.name : username,
        role: flags.role === "admin" ? "admin" : "member",
        active: true,
        sessionVersion: 1,
        passwordHash: hashPassword(passwordFrom(flags)),
        createdAt: now,
        updatedAt: now,
        lastLoginAt: null,
      };
      await writeUsers([...users, user]);
      console.log(`created ${user.username} (${user.role}), id ${user.id}`);
      return;
    }

    case "reset-password": {
      const user = find(users, positional[0]);
      user.passwordHash = hashPassword(passwordFrom(flags));
      user.sessionVersion += 1;
      user.updatedAt = new Date().toISOString();
      await writeUsers(users);
      console.log(`password updated for ${user.username}; existing sessions revoked`);
      return;
    }

    case "disable":
    case "enable": {
      const user = find(users, positional[0]);
      user.active = command === "enable";
      user.sessionVersion += 1;
      user.updatedAt = new Date().toISOString();
      await writeUsers(users);
      console.log(`${user.username} is now ${user.active ? "enabled" : "disabled"}`);
      return;
    }

    case "role": {
      const user = find(users, positional[0]);
      const role = positional[1];
      if (role !== "admin" && role !== "member") {
        console.error("usage: users.mjs role <username> admin|member");
        process.exit(1);
      }
      user.role = role;
      user.updatedAt = new Date().toISOString();
      await writeUsers(users);
      console.log(`${user.username} is now ${role}`);
      return;
    }

    case "revoke": {
      const user = find(users, positional[0]);
      user.sessionVersion += 1;
      user.updatedAt = new Date().toISOString();
      await writeUsers(users);
      console.log(`all sessions revoked for ${user.username}`);
      return;
    }

    case "delete-data": {
      const user = find(users, positional[0]);
      try {
        await unlink(stateFile(user.id));
        console.log(`deleted synced progress for ${user.username}`);
      } catch (error) {
        if (error.code === "ENOENT") console.log(`no synced progress for ${user.username}`);
        else throw error;
      }
      return;
    }

    case "delete": {
      const user = find(users, positional[0]);
      if (!flags.yes) {
        console.error(`error: this removes the account and its progress. Re-run with --yes to confirm.`);
        process.exit(1);
      }
      await writeUsers(users.filter((u) => u.id !== user.id));
      try {
        await unlink(stateFile(user.id));
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      console.log(`deleted ${user.username}`);
      return;
    }

    default:
      console.error(
        [
          "usage: node deploy/users.mjs <command>",
          "",
          "  list",
          "  add <username> [--name 'Full Name'] [--role admin] [--password 'secret']",
          "  reset-password <username> [--password 'secret']",
          "  disable <username> | enable <username>",
          "  role <username> admin|member",
          "  revoke <username>",
          "  delete-data <username>",
          "  delete <username> --yes",
        ].join("\n"),
      );
      process.exit(1);
  }
}

await main();
