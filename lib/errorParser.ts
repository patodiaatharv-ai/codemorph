export interface ParsedCodeError {
  line: number;
  column?: number;
  message: string;
}

// Languages with a dedicated compile-error parser below. For these, if the specific pattern
// doesn't match, the output isn't a compile-time error (most likely a runtime exception, e.g.
// a Java stack trace) — we deliberately do NOT fall back to the generic parser for these,
// since the generic "file:line" pattern would otherwise latch onto an unrelated line number
// from a runtime stack trace (e.g. a JDK-internal frame like `Scanner.java:1471`) and mislabel
// it as an error in the user's own file.
const LANGUAGES_WITH_SPECIFIC_PARSER = new Set(["java", "c", "cpp", "csharp", "rust", "go", "python"]);

function trySpecific(language: string, output: string): ParsedCodeError | null {
  switch (language) {
    case "java": {
      const m = output.match(/\.java:(\d+): error: (.+)/);
      return m ? { line: Number(m[1]), message: m[2].trim() } : null;
    }
    case "c":
    case "cpp": {
      const m = output.match(/\.(?:c|cpp|cc|h|hpp):(\d+):(\d+): error: (.+)/);
      return m ? { line: Number(m[1]), column: Number(m[2]), message: m[3].trim() } : null;
    }
    case "csharp": {
      const m = output.match(/\((\d+),(\d+)\): error CS\d+: (.+)/);
      return m ? { line: Number(m[1]), column: Number(m[2]), message: m[3].trim() } : null;
    }
    case "rust": {
      const loc = output.match(/-->\s*\S+:(\d+):(\d+)/);
      if (!loc) return null;
      const errLine = output.match(/error(?:\[E\d+\])?:\s*(.+)/);
      return { line: Number(loc[1]), column: Number(loc[2]), message: errLine ? errLine[1].trim() : "Syntax error" };
    }
    case "go": {
      const m = output.match(/\.go:(\d+):(\d+):\s*(.+)/);
      return m ? { line: Number(m[1]), column: Number(m[2]), message: m[3].trim() } : null;
    }
    case "python": {
      // A Python traceback's last "File ... line N" frame is always the user's own file/line,
      // whether it's a SyntaxError or a runtime exception — unlike Java/C/etc., there's no
      // "internal library file" confusion risk here, so this stays useful for both cases.
      const fileMatches = [...output.matchAll(/File "[^"]+", line (\d+)/g)];
      const last = fileMatches[fileMatches.length - 1];
      if (!last) return null;
      const lines = output.trim().split("\n");
      const lastLine = lines[lines.length - 1]?.trim();
      return { line: Number(last[1]), message: lastLine || "Syntax error" };
    }
    default:
      return null;
  }
}

// Covers "file:line[:col]: message"-style compiler/interpreter output for languages without a
// dedicated parser above (php, ruby, javascript, typescript, swift, dart, scala, lua, perl, sql).
function tryGeneric(output: string): ParsedCodeError | null {
  const m = output.match(/:(\d+)(?::(\d+))?:?\s*(?:error|Error|Fatal error|SyntaxError)?:?\s*(.+)/);
  if (!m) return null;
  return { line: Number(m[1]), column: m[2] ? Number(m[2]) : undefined, message: m[3].trim() };
}

export function parseCodeError(language: string, output: string | undefined | null): ParsedCodeError | null {
  if (!output?.trim()) return null;
  if (LANGUAGES_WITH_SPECIFIC_PARSER.has(language)) {
    return trySpecific(language, output);
  }
  return tryGeneric(output);
}
