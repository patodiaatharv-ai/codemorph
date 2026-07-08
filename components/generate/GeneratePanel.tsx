"use client";

import CodeEditor from "@/components/editor/CodeEditor";
import LanguageSelect from "@/components/editor/LanguageSelect";
import Button from "@/components/ui/Button";
import { findLanguage } from "@/lib/languages";

interface GeneratePanelProps {
  prompt: string;
  onPromptChange: (v: string) => void;
  language: string;
  onLanguageChange: (id: string) => void;
  onGenerate: () => void;
  generating: boolean;
  code: string | null;
  error: string | null;
  editorTheme: "vs-dark" | "light";
  onCopy: () => void;
  onDownload: () => void;
  onOpenInRun: () => void;
}

export default function GeneratePanel({
  prompt,
  onPromptChange,
  language,
  onLanguageChange,
  onGenerate,
  generating,
  code,
  error,
  editorTheme,
  onCopy,
  onDownload,
  onOpenInRun,
}: GeneratePanelProps) {
  const monacoLang = findLanguage(language)?.monacoId ?? "plaintext";

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-panel-border bg-panel px-3 py-2">
        <LanguageSelect value={language} onChange={onLanguageChange} label="Language" />
        <Button variant="primary" onClick={onGenerate} disabled={generating || !prompt.trim()}>
          {generating ? "Generating…" : "Generate  (Ctrl+Enter)"}
        </Button>
      </div>
      <div className="flex flex-1 overflow-hidden">
        <div className="flex w-[38%] min-w-[320px] flex-col border-r border-panel-border bg-background">
          <div className="border-b border-panel-border bg-panel px-3 py-1.5 text-xs font-medium text-foreground/60">
            Prompt
          </div>
          <textarea
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                onGenerate();
              }
            }}
            className="flex-1 resize-none bg-background p-3 text-sm outline-none"
            placeholder="Describe what you want the code to do, e.g. 'a function that checks if a number is prime'"
          />
        </div>
        <div className="flex flex-1 flex-col bg-background">
          <div className="flex h-8 items-center justify-between border-b border-panel-border bg-panel px-3 text-xs font-medium text-foreground/60">
            <span>Generated code</span>
            {code && (
              <div className="flex gap-3">
                <button onClick={onOpenInRun} className="text-xs text-foreground/60 hover:text-foreground">
                  Open in Run
                </button>
                <button onClick={onCopy} className="text-xs text-foreground/60 hover:text-foreground">
                  Copy
                </button>
                <button onClick={onDownload} className="text-xs text-foreground/60 hover:text-foreground">
                  Download
                </button>
              </div>
            )}
          </div>
          <div className="flex-1 bg-background">
            {code ? (
              <CodeEditor value={code} onChange={() => {}} language={monacoLang} theme={editorTheme} readOnly />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-foreground/40">
                {generating
                  ? "Generating…"
                  : error
                    ? "Generation failed — see details below."
                    : "Generated code will appear here."}
              </div>
            )}
          </div>
          {error && <p className="border-t border-panel-border bg-background p-3 text-sm text-red-400">{error}</p>}
        </div>
      </div>
    </div>
  );
}
