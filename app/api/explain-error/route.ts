import { NextResponse } from "next/server";
import { explainError } from "@/lib/llm";
import type { ExplainErrorRequest } from "@/lib/types";

export async function POST(request: Request) {
  let body: ExplainErrorRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.language || !body.code || !body.errorMessage) {
    return NextResponse.json({ error: "language, code, and errorMessage are required." }, { status: 400 });
  }

  try {
    const result = await explainError(body);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error explaining the error." },
      { status: 500 }
    );
  }
}
