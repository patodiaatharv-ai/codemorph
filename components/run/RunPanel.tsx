"use client";

import { useEffect, useMemo, useState } from "react";
import CodeEditor, { CodeEditorMarker } from "@/components/editor/CodeEditor";
import LanguageSelect from "@/components/editor/LanguageSelect";
import Button from "@/components/ui/Button";
import OutputPanel from "./OutputPanel";
import LiveTerminal from "./LiveTerminal";
import PyodideTerminal from "./PyodideTerminal";
import FileTabs, { RunFileTab } from "./FileTabs";
import { findLanguage } from "@/lib/languages";
import { parseCodeError } from "@/lib/errorParser";
import type { OptimizationLevel, RunFile, RunResult } from "@/lib/types";

const OPT_LEVELS: OptimizationLevel[] = ["-O0", "-O1", "-O2", "-O3"];

interface RunPanelProps {
  language: string;
  onLanguageChange: (id: string) => void;
  code: string;
  // The entry file's code, always used for Run/live execution — may differ from `code` (the
  // currently-active editor tab) when a secondary file tab is selected.
  entryCode: string;
  onCodeChange: (v: string) => void;
  stdin: string;
  onStdinChange: (v: string) => void;
  optimizationLevel: OptimizationLevel;
  onOptimizationLevelChange: (level: OptimizationLevel) => void;
  onRun: () => void;
  running: boolean;
  result: RunResult | null;
  editorTheme: "vs-dark" | "light";
  onCursorChange: (pos: { line: number; column: number }) => void;
  onUpload: (file: File) => void;
  onDownload: () => void;
  files: RunFileTab[];
  activeFileId: string;
  onFileSelect: (id: string) => void;
  onFileAdd: () => void;
  onFileRename: (id: string) => void;
  onFileDelete: (id: string) => void;
  additionalFiles: RunFile[];
}

interface Enrichment {
  forOutput: string;
  text: string;
}

export default function RunPanel({
  language,
  onLanguageChange,
  code,
  entryCode,
  onCodeChange,
  stdin,
  onStdinChange,
  optimizationLevel,
  onOptimizationLevelChange,
  onRun,
  running,
  result,
  editorTheme,
  onCursorChange,
  onUpload,
  onDownload,
  files,
  activeFileId,
  onFileSelect,
  onFileAdd,
  onFileRename,
  onFileDelete,
  additionalFiles,
}: RunPanelProps) {
  const monacoLang = findLanguage(language)?.monacoId ?? "plaintext";
  // Python's live terminal runs entirely client-side via Pyodide/WASM (see PyodideTerminal) —
  // no server dependency, so it works identically on the deployed site as it does locally.
  const isPythonLive = language === "python";
  // Java's live terminal still shells out to a real local JDK via the WebSocket dev server (see
  // server/live-run-server.mjs) — intentionally local-only/unsandboxed, not part of the public
  // deployment. Fall back to the normal batch stdin-box flow there instead of a dead connection.
  const liveRunConfigured = Boolean(process.env.NEXT_PUBLIC_LIVE_RUN_WS_URL);
  const isJavaLive = liveRunConfigured && language === "java";
  const isLive = isPythonLive || isJavaLive;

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
          {findLanguage(language)?.supportsOptLevel && (
            <label className="flex items-center gap-1.5 text-xs text-foreground/60">
              Optimize
              <select
                value={optimizationLevel}
                onChange={(e) => onOptimizationLevelChange(e.target.value as OptimizationLevel)}
                className="rounded border border-panel-border bg-panel px-1.5 py-1 text-xs text-foreground outline-none"
              >
                {OPT_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </label>
          )}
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
        <div
          className={`flex flex-1 flex-col border-r border-panel-border transition-shadow duration-300 ${isRunning ? "glow-running" : ""}`}
        >
          <FileTabs
            files={files}
            activeFileId={activeFileId}
            onSelect={onFileSelect}
            onAdd={onFileAdd}
            onRename={onFileRename}
            onDelete={onFileDelete}
          />
          <div className="flex-1">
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
        </div>
        {isPythonLive ? (
          <div className="w-[38%] min-w-[320px]">
            <PyodideTerminal
              code={entryCode}
              files={additionalFiles}
              runSignal={liveRunSignal}
              theme={editorTheme === "vs-dark" ? "dark" : "light"}
              onStatus={setLiveStatus}
              onError={setLiveErrorOutput}
            />
          </div>
        ) : isJavaLive ? (
          <div className="w-[38%] min-w-[320px]">
            <LiveTerminal
              language="java"
              code={entryCode}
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
