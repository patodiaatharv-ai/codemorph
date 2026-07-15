"use client";

import CodeEditor from "@/components/editor/CodeEditor";

interface DecompilePanelProps {
  onUpload: (file: File) => void;
  decompiling: boolean;
  fileName: string | null;
  source: string | null;
  error: string | null;
  editorTheme: "vs-dark" | "light";
  onCopy: () => void;
  onDownload: () => void;
  onOpenInRun: () => void;
}

// Standalone tab: upload a compiled .class file, get real reconstructed Java source back (via
// CFR, see lib/decompile.ts). Local-dev-only — needs a JDK on PATH, so this errors out cleanly
// on the public Vercel deployment, same limitation as the live Java terminal.
export default function DecompilePanel({
  onUpload,
  decompiling,
  fileName,
  source,
  error,
  editorTheme,
  onCopy,
  onDownload,
  onOpenInRun,
}: DecompilePanelProps) {
  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-panel-border bg-panel px-3 py-2">
        <span className="text-sm text-foreground/60">Java bytecode → source decompiler (local only, needs a JDK)</span>
        <label className="cursor-pointer rounded border border-panel-border px-3 py-1.5 text-sm hover:bg-panel-border">
          {decompiling ? "Decompiling…" : "Upload .class file"}
          <input
            type="file"
            accept=".class"
            className="hidden"
            suppressHydrationWarning
            disabled={decompiling}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUpload(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <div className="flex flex-1 flex-col bg-background">
        <div className="flex h-8 items-center justify-between border-b border-panel-border bg-panel px-3 text-xs font-medium text-foreground/60">
          <span>{fileName ? `Decompiled from ${fileName}` : "Decompiled source"}</span>
          {source && (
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
          {source ? (
            <CodeEditor value={source} onChange={() => {}} language="java" theme={editorTheme} readOnly />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-sm text-foreground/40">
              {decompiling ? (
                "Decompiling…"
              ) : error ? (
                "Decompilation failed — see details below."
              ) : (
                <>
                  <p>Upload a compiled .class file to see its reconstructed Java source.</p>
                  <p className="text-xs">
                    A .class file is what `javac` produces from a .java file — not the .java file itself.
                  </p>
                </>
              )}
            </div>
          )}
        </div>
        {error && <p className="border-t border-panel-border bg-background p-3 text-sm text-red-400">{error}</p>}
      </div>
    </div>
  );
}
