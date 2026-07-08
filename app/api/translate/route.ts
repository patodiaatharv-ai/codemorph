import { NextResponse } from "next/server";
import { translateCode } from "@/lib/llm";
import type { TranslateRequest } from "@/lib/types";

export async function POST(request: Request) {
  let body: TranslateRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.sourceCode?.trim() || !body.targetLanguage || !body.sourceLanguage) {
    return NextResponse.json(
      { error: "sourceCode, sourceLanguage, and targetLanguage are required." },
      { status: 400 }
    );
  }

  try {
    const result = await translateCode(body);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error translating code." },
      { status: 500 }
    );
  }
}
