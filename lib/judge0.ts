import JSZip from "jszip";
import { findLanguage } from "./languages";
import type { OptimizationLevel, RunFile, RunResult } from "./types";

// ce.judge0.com's own /config_info reports defaults of 5s CPU / 10s wall / 256MB — fine for
// "Hello World" but too tight for anything with real loops/recursion/allocation, which is
// exactly what caused "can't run complex code" feedback. Raise them within the instance's own
// advertised maxima (max_cpu_time_limit 20, max_wall_time_limit 30, max_memory_limit 2048000).
const CPU_TIME_LIMIT = 15;
const WALL_TIME_LIMIT = 25;
const MEMORY_LIMIT_KB = 512000;
const STACK_LIMIT_KB = 128000;

const JUDGE0_BASE = process.env.JUDGE0_API_URL ?? "https://ce.judge0.com";

function decodeBase64(value: string | null): string {
  return value ? Buffer.from(value, "base64").toString("utf-8") : "";
}

// Judge0 always compiles Java as "Main.java" with no way to override the filename in
// single-file mode, so any `public class` name other than Main fails to compile. Rename the
// public class (and its references) to Main before submission so any class name works.
// String/char literals and comments are left untouched so this can't corrupt program output
// (e.g. a println containing the class name as text).
function normalizeJavaSource(code: string): string {
  const match = code.match(/\bpublic\s+(?:(?:final|abstract|strictfp)\s+)*class\s+([A-Za-z_$][A-Za-z0-9_$]*)/);
  if (!match || match[1] === "Main") return code;
  const namePattern = new RegExp(`\\b${match[1]}\\b`, "g");

  const protectedSegment = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g;
  let result = "";
  let lastIndex = 0;
  let segment: RegExpExecArray | null;
  while ((segment = protectedSegment.exec(code)) !== null) {
    result += code.slice(lastIndex, segment.index).replace(namePattern, "Main");
    result += segment[0];
    lastIndex = protectedSegment.lastIndex;
  }
  result += code.slice(lastIndex).replace(namePattern, "Main");
  return result;
}

export async function executeCode(
  languageId: string,
  code: string,
  stdin: string,
  optimizationLevel?: OptimizationLevel,
  additionalFiles?: RunFile[]
): Promise<RunResult> {
  const meta = findLanguage(languageId);
  if (!meta) {
    return {
      success: false,
      stdout: "",
      stderr: "",
      statusDescription: "Unsupported language",
      exitCode: null,
      elapsedMs: 0,
      languageUsed: languageId,
      error: `Language "${languageId}" is not currently available on the execution backend.`,
    };
  }

  const submittedCode = meta.id === "java" ? normalizeJavaSource(code) : code;

  let additionalFilesBase64: string | undefined;
  if (additionalFiles && additionalFiles.length > 0) {
    const zip = new JSZip();
    for (const file of additionalFiles) {
      if (file.name.trim()) zip.file(file.name, file.content);
    }
    additionalFilesBase64 = await zip.generateAsync({ type: "base64" });
  }

  const start = Date.now();
  let res: Response;
  try {
    res = await fetch(`${JUDGE0_BASE}/submissions?wait=true&base64_encoded=true`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source_code: Buffer.from(submittedCode, "utf-8").toString("base64"),
        language_id: meta.judge0Id,
        stdin: Buffer.from(stdin ?? "", "utf-8").toString("base64"),
        cpu_time_limit: CPU_TIME_LIMIT,
        wall_time_limit: WALL_TIME_LIMIT,
        memory_limit: MEMORY_LIMIT_KB,
        stack_limit: STACK_LIMIT_KB,
        ...(meta.supportsOptLevel && optimizationLevel ? { compiler_options: optimizationLevel } : {}),
        ...(additionalFilesBase64 ? { additional_files: additionalFilesBase64 } : {}),
      }),
    });
  } catch (err) {
    return {
      success: false,
      stdout: "",
      stderr: "",
      statusDescription: "Network error",
      exitCode: null,
      elapsedMs: Date.now() - start,
      languageUsed: meta.label,
      error: `Could not reach execution backend: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const elapsedMs = Date.now() - start;

  if (!res.ok) {
    const text = await res.text();
    return {
      success: false,
      stdout: "",
      stderr: "",
      statusDescription: "Backend error",
      exitCode: null,
      elapsedMs,
      languageUsed: meta.label,
      error: `Execution backend error (${res.status}): ${text}`,
    };
  }

  const data = await res.json();

  return {
    success: data.status?.id === 3,
    stdout: decodeBase64(data.stdout),
    stderr: decodeBase64(data.stderr),
    compileOutput: data.compile_output ? decodeBase64(data.compile_output) : undefined,
    statusDescription: data.status?.description ?? "Unknown",
    exitCode: typeof data.exit_code === "number" ? data.exit_code : null,
    elapsedMs,
    execTimeSeconds: data.time ? Number(data.time) : undefined,
    memoryKb: typeof data.memory === "number" ? data.memory : undefined,
    languageUsed: meta.label,
    compilerName: meta.compilerName,
  };
}
