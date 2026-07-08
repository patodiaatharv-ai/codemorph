import { NextResponse } from "next/server";
import { generateCode } from "@/lib/llm";
import type { GenerateRequest } from "@/lib/types";

export async function POST(request: Request) {
  let body: GenerateRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.prompt?.trim() || !body.language) {
    return NextResponse.json({ error: "prompt and language are required." }, { status: 400 });
  }

  try {
    const result = await generateCode(body);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error generating code." },
      { status: 500 }
    );
  }
}
