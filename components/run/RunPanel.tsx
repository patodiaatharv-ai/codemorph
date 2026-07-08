"use client";

import { useEffect, useMemo, useState } from "react";
import CodeEditor, { CodeEditorMarker } from "@/components/editor/CodeEditor";
import LanguageSelect from "@/components/editor/LanguageSelect";
import Button from "@/components/ui/Button";
import OutputPanel from "./OutputPanel";
import LiveTerminal from "./LiveTerminal";
import { findLanguage, LIVE_RUN_LANGUAGES } from "@/lib/languages";
import { parseCodeError } from "@/lib/errorParser";
import type { RunResult } from "@/lib/types";

interface RunPanelProps {
  language: string;
  onLanguageChange: (id: string) => void;
  code: string;
  onCodeChange: (v: string) => void;
  stdin: string;
  onStdinChange: (v: string) => void;
  onRun: () => void;
  running: boolean;
  result: RunResult | null;
  editorTheme: "vs-dark" | "light";
  onCursorChange: (pos: { line: number; column: number }) => void;
  onUpload: (file: File) => void;
  onDownload: () => void;
}

interface Enrichment {
  forOutput: string;
  text: string;
}

export default function RunPanel({
  language,
  onLanguageChange,
  code,
  onCodeChange,
  stdin,
  onStdinChange,
  onRun,
  running,
  result,
  editorTheme,
  onCursorChange,
  onUpload,
  onDownload,
}: RunPanelProps) {
  const monacoLang = findLanguage(language)?.monacoId ?? "plaintext";
  // The live-run WebSocket server is a local-only, unsandboxed dev tool (see
  // server/live-run-server.mjs) — it's intentionally not part of the public deployment.
  // Fall back to the normal batch stdin-box flow there instead of a dead connection attempt.
  const liveRunConfigured = Boolean(process.env.NEXT_PUBLIC_LIVE_RUN_WS_URL);
  const isLive = liveRunConfigured && LIVE_RUN_LANGUAGES.has(language);

  const [liveRunSignal, setLiveRunSignal] = useState(0);
  const [liveStatus, setLiveStatus] = useState<"idle" | "running" | "exited" | "error">("idle");
  const [liveErrorOutput, setLiveErrorOutput] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [enrichment, setEnrichment] = useState<Enrichment | null>(null);

  const batchErrorOutput = useMemo(() => {
    if (isLive || !result || result.success) return null;
    return result.compileOutput || result.stderr || result.error || null;
  }, [isLive, result]);

  const errorOutput = dismissed ? null : isLive ? liveErrorOutput : batchErrorOutput;

  const baseError = useMemo(() => (errorOutput ? parseCodeError(language, errorOutput) : null), [errorOutput, language]);

  // Fetch an AI-generated fix suggestion once per new error. This effect's only synchronous
  // action is starting the fetch — the resulting setState happens inside the .then callback,
  // never synchronously in the effect body.
  useEffect(() => {
    if (!errorOutput || !baseError) return;
    let cancelled = false;
    fetch("/api/explain-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language, code, errorMessage: errorOutput.slice(0, 2000) }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.explanation) {
          setEnrichment({ forOutput: errorOutput, text: data.explanation });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorOutput]);

  const markers: CodeEditorMarker[] = useMemo(() => {
    if (!baseError) return [];
    const message =
      enrichment && enrichment.forOutput === errorOutput
        ? `${baseError.message}\n\nSuggested fix: ${enrichment.text}`
        : baseError.message;
    return [{ line: baseError.line, column: baseError.column, message }];
  }, [baseError, enrichment, errorOutput]);

  const handleCodeChange = (v: string) => {
    setDismissed(true);
    onCodeChange(v);
  };

  const handleRun = () => {
    setDismissed(false);
    setLiveErrorOutput(null);
    if (isLive) {
      setLiveRunSignal((n) => n + 1);
    } else {
      onRun();
    }
  };

  const isRunning = isLive ? liveStatus === "running" : running;

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-panel-border bg-panel px-3 py-2">
        <div className="flex items-center gap-3">
          <LanguageSelect value={language} onChange={onLanguageChange} label="Language" />
          {isLive && (
            <span className="flex items-center gap-1.5 rounded bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
              <span
                className={`h-1.5 w-1.5 rounded-full bg-emerald-400 ${liveStatus === "running" ? "live-dot" : ""}`}
              />
              Live terminal
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label className="cursor-pointer rounded border border-panel-border px-3 py-1.5 text-sm hover:bg-panel-border">
            Upload
            <input
              type="file"
              className="hidden"
              suppressHydrationWarning
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUpload(file);
                e.target.value = "";
              }}
            />
          </label>
          <Button variant="secondary" onClick={onDownload}>
            Download
          </Button>
          <Button variant="primary" onClick={handleRun} disabled={isRunning}>
            {isRunning ? "Running…" : "Run  (Ctrl+Enter)"}
          </Button>
        </div>
      </div>
      <div className="flex flex-1 overflow-hidden">
        <div className={`flex-1 border-r border-panel-border transition-shadow duration-300 ${isRunning ? "glow-running" : ""}`}>
          <CodeEditor
            value={code}
            onChange={handleCodeChange}
            language={monacoLang}
            theme={editorTheme}
            onRunShortcut={handleRun}
            onCursorChange={onCursorChange}
            markers={markers}
          />
        </div>
        {isLive ? (
          <div className="w-[38%] min-w-[320px]">
            <LiveTerminal
              language={language as "python" | "java"}
              code={code}
              runSignal={liveRunSignal}
              theme={editorTheme === "vs-dark" ? "dark" : "light"}
              onStatus={setLiveStatus}
              onError={setLiveErrorOutput}
            />
          </div>
        ) : (
          <div className="flex w-[38%] min-w-[320px] flex-col bg-background">
            <div className="h-1/3 border-b border-panel-border">
              <div className="border-b border-panel-border bg-panel px-3 py-1.5 text-xs font-medium text-foreground/60">
                stdin
              </div>
              <textarea
                value={stdin}
                onChange={(e) => onStdinChange(e.target.value)}
                className="h-[calc(100%-2rem)] w-full resize-none bg-background p-3 font-mono text-sm outline-none"
                placeholder="Program input (optional)"
              />
            </div>
            <div className="flex-1 overflow-hidden">
              <OutputPanel result={result} running={running} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
