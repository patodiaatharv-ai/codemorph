"use client";

import { ReactNode } from "react";
import CodeEditor from "@/components/editor/CodeEditor";
import LanguageSelect from "@/components/editor/LanguageSelect";
import Button from "@/components/ui/Button";
import TranslationOptions from "./TranslationOptions";
import FidelityReport, { fidelityLineCount } from "./FidelityReport";
import ExplanationPanel from "./ExplanationPanel";
import { findLanguage } from "@/lib/languages";
import type { TranslateRequest, TranslateResult } from "@/lib/types";

interface TranslatePanelProps {
  sourceLanguage: string;
  onSourceLanguageChange: (id: string) => void;
  targetLanguage: string;
  onTargetLanguageChange: (id: string) => void;
  sourceCode: string;
  onSourceCodeChange: (v: string) => void;
  style: TranslateRequest["style"];
  onStyleChange: (s: TranslateRequest["style"]) => void;
  preserveFormatting: boolean;
  onPreserveFormattingChange: (v: boolean) => void;
  onTranslate: () => void;
  translating: boolean;
  result: TranslateResult | null;
  error: string | null;
  editorTheme: "vs-dark" | "light";
  onCursorChange: (pos: { line: number; column: number }) => void;
  onUpload: (file: File) => void;
  onDownload: () => void;
  onCopy: () => void;
}

export default function TranslatePanel(props: TranslatePanelProps) {
  const {
    sourceLanguage,
    onSourceLanguageChange,
    targetLanguage,
    onTargetLanguageChange,
    sourceCode,
    onSourceCodeChange,
    style,
    onStyleChange,
    preserveFormatting,
    onPreserveFormattingChange,
    onTranslate,
    translating,
    result,
    error,
    editorTheme,
    onCursorChange,
    onUpload,
    onDownload,
    onCopy,
  } = props;

  const sourceMonacoLang = sourceLanguage === "auto" ? "plaintext" : findLanguage(sourceLanguage)?.monacoId ?? "plaintext";
  const targetMonacoLang = findLanguage(targetLanguage)?.monacoId ?? "plaintext";

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-panel-border bg-panel px-3 py-2">
        <div className="flex items-center gap-2">
          <LanguageSelect value={sourceLanguage} onChange={onSourceLanguageChange} includeAutoDetect label="From" />
          <span className="text-foreground/40">→</span>
          <LanguageSelect value={targetLanguage} onChange={onTargetLanguageChange} label="To" />
        </div>
        <TranslationOptions
          style={style}
          onStyleChange={onStyleChange}
          preserveFormatting={preserveFormatting}
          onPreserveFormattingChange={onPreserveFormattingChange}
        />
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
          <Button variant="primary" onClick={onTranslate} disabled={translating || !sourceCode.trim()}>
            {translating ? "Translating…" : "Translate  (Ctrl+Shift+T)"}
          </Button>
        </div>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex h-[55%] min-h-[200px]">
          <div className="flex-1 border-r border-panel-border">
            <PanelHeader label="Source" />
            <div className="h-[calc(100%-2rem)] bg-background">
              <CodeEditor
                value={sourceCode}
                onChange={onSourceCodeChange}
                language={sourceMonacoLang}
                theme={editorTheme}
                onTranslateShortcut={onTranslate}
                onCursorChange={onCursorChange}
              />
            </div>
          </div>
          <div className="flex-1">
            <PanelHeader
              label="Translated"
              trailing={
                result?.translatedCode ? (
                  <div className="flex gap-3">
                    <button onClick={onCopy} className="text-xs text-foreground/60 hover:text-foreground">
                      Copy
                    </button>
                    <button onClick={onDownload} className="text-xs text-foreground/60 hover:text-foreground">
                      Download
                    </button>
                  </div>
                ) : null
              }
            />
            <div className="h-[calc(100%-2rem)] bg-background">
              {result?.translatedCode ? (
                <CodeEditor
                  value={result.translatedCode}
                  onChange={() => {}}
                  language={targetMonacoLang}
                  theme={editorTheme}
                  readOnly
                />
              ) : (
                <EmptyState translating={translating} error={error} result={result} />
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto border-t border-panel-border bg-background p-3">
          {error && <p className="text-sm text-red-400">{error}</p>}
          {result && !result.compatible && (
            <div className="rounded border border-red-500/30 bg-red-500/10 p-3">
              <h3 className="mb-1 text-sm font-semibold text-red-300">Translation not possible</h3>
              <p className="text-sm text-red-200/90">{result.incompatibilityReason}</p>
              {result.unsupportedFeatures && result.unsupportedFeatures.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-red-200/80">
                  {result.unsupportedFeatures.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {result && result.compatible && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {result.fidelityReport && <FidelityReport report={result.fidelityReport} />}
              {result.explanation && (
                <ExplanationPanel
                  explanation={result.explanation}
                  startIndex={result.fidelityReport ? fidelityLineCount(result.fidelityReport) : 0}
                />
              )}
              {result.detectedLanguage && (
                <p className="text-xs text-foreground/50 lg:col-span-2">
                  Detected source language: {result.detectedLanguage}
                  {typeof result.detectedConfidence === "number" && ` (${result.detectedConfidence}%)`}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PanelHeader({ label, trailing }: { label: string; trailing?: ReactNode }) {
  return (
    <div className="flex h-8 items-center justify-between border-b border-panel-border bg-panel px-3 text-xs font-medium text-foreground/60">
      <span>{label}</span>
      {trailing}
    </div>
  );
}

function EmptyState({
  translating,
  error,
  result,
}: {
  translating: boolean;
  error: string | null;
  result: TranslateResult | null;
}) {
  if (translating) {
    return <div className="flex h-full items-center justify-center text-sm text-foreground/40">Translating…</div>;
  }
  if (error) {
    return <div className="flex h-full items-center justify-center text-sm text-red-400">Translation failed</div>;
  }
  if (result && !result.compatible) {
    return (
      <div className="flex h-full items-center justify-center px-6 text-center text-sm text-foreground/40">
        Translation not possible — see details below.
      </div>
    );
  }
  return (
    <div className="flex h-full items-center justify-center text-sm text-foreground/40">
      Translated code will appear here.
    </div>
  );
}
