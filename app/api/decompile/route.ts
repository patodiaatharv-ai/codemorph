import { NextResponse } from "next/server";
import { decompileJavaClass } from "@/lib/decompile";

export async function POST(request: Request) {
  let body: { fileName?: string; contentBase64?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.fileName || !body.contentBase64) {
    return NextResponse.json({ error: "fileName and contentBase64 are required." }, { status: 400 });
  }
  if (!body.fileName.endsWith(".class")) {
    return NextResponse.json({ error: "Only .class files are supported for decompilation." }, { status: 400 });
  }

  const className = body.fileName.replace(/\.class$/, "");
  try {
    const bytes = Buffer.from(body.contentBase64, "base64");
    const source = await decompileJavaClass(bytes, className);
    return NextResponse.json({ source });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Decompilation failed." },
      { status: 500 }
    );
  }
}
