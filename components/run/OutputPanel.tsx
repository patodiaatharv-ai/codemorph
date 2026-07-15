import type { RunResult } from "@/lib/types";

interface OutputPanelProps {
  result: RunResult | null;
  running: boolean;
}

export default function OutputPanel({ result, running }: OutputPanelProps) {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-panel-border px-3 py-1.5 text-xs font-medium text-foreground/60">
        <span>Console</span>
        {result && !result.error && (
          <div className="flex items-center gap-3">
            {result.compilerName && (
              <span className="text-foreground/40" title="Real toolchain that compiled/ran this code — not an LLM.">
                {result.compilerName}
              </span>
            )}
            <StatusChip label="Status" value={result.statusDescription} tone={result.success ? "ok" : "error"} />
            <StatusChip label="Exit" value={result.exitCode ?? "—"} tone="neutral" />
            {typeof result.execTimeSeconds === "number" && (
              <StatusChip label="Time" value={`${result.execTimeSeconds}s`} tone="neutral" />
            )}
            {typeof result.memoryKb === "number" && (
              <StatusChip label="Memory" value={`${Math.round(result.memoryKb / 1024)}MB`} tone="neutral" />
            )}
          </div>
        )}
      </div>
      <div className="flex-1 overflow-auto p-3 font-mono text-sm whitespace-pre-wrap">
        {running && <p className="text-foreground/50">Running…</p>}
        {!running && !result && <p className="text-foreground/40">Run your code to see output here.</p>}
        {!running && result?.error && <p className="text-red-400">{result.error}</p>}
        {!running && result && !result.error && (
          <>
            {result.compileOutput && (
              <div className="mb-3">
                <p className="mb-1 text-xs uppercase tracking-wide text-foreground/40">Compile output</p>
                <pre className="whitespace-pre-wrap text-amber-400">{result.compileOutput}</pre>
              </div>
            )}
            {result.stdout && <pre className="whitespace-pre-wrap text-foreground">{result.stdout}</pre>}
            {result.stderr && <pre className="whitespace-pre-wrap text-red-400">{result.stderr}</pre>}
            {!result.stdout && !result.stderr && !result.compileOutput && (
              <p className="text-foreground/40">(no output)</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function StatusChip({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: "ok" | "error" | "warn" | "neutral";
}) {
  const colors: Record<typeof tone, string> = {
    ok: "text-emerald-400",
    error: "text-red-400",
    warn: "text-amber-400",
    neutral: "text-foreground/60",
  };
  return (
    <span className={colors[tone]}>
      {label}: {value}
    </span>
  );
}
