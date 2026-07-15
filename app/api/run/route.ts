import { NextResponse } from "next/server";
import { executeCode } from "@/lib/judge0";
import type { RunRequest } from "@/lib/types";

export async function POST(request: Request) {
  let body: RunRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.language || typeof body.code !== "string") {
    return NextResponse.json({ error: "language and code are required." }, { status: 400 });
  }

  try {
    const result = await executeCode(
      body.language,
      body.code,
      body.stdin ?? "",
      body.optimizationLevel,
      body.additionalFiles
    );
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error running code." },
      { status: 500 }
    );
  }
}
