import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
import { getState, putState } from "@/lib/server/state-store";
import { emptySnapshot, sanitizeSnapshot } from "@/lib/snapshot";

const MAX_BODY_BYTES = 32 * 1024 * 1024;

export async function GET() {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const state = await getState(auth.user.id);
  return NextResponse.json({
    rev: state.rev,
    updatedAt: state.updatedAt,
    data: sanitizeSnapshot(state.data) ?? emptySnapshot(),
  });
}

export async function PUT(request: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Too large" }, { status: 413 });
  }

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Too large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const { baseRev, data } = body as { baseRev?: unknown; data?: unknown };
  if (typeof baseRev !== "number" || !Number.isInteger(baseRev) || baseRev < 0) {
    return NextResponse.json({ error: "Invalid revision" }, { status: 400 });
  }

  const snapshot = sanitizeSnapshot(data);
  if (!snapshot) return NextResponse.json({ error: "Invalid state" }, { status: 400 });

  const result = await putState(auth.user.id, baseRev, snapshot);
  if (!result.ok) {
    return NextResponse.json(
      {
        error: "conflict",
        rev: result.state.rev,
        updatedAt: result.state.updatedAt,
        data: result.state.data,
      },
      { status: 409 },
    );
  }

  return NextResponse.json({ rev: result.rev, updatedAt: result.updatedAt });
}
