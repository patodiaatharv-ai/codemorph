"use client";

import { useCallback, useEffect, useState } from "react";
import TopNav from "@/components/layout/TopNav";
import StatusBar from "@/components/layout/StatusBar";
import RunPanel from "@/components/run/RunPanel";
import TranslatePanel from "@/components/translate/TranslatePanel";
import GeneratePanel from "@/components/generate/GeneratePanel";
import DecompilePanel from "@/components/decompile/DecompilePanel";
import { useSwipeTabs } from "@/hooks/useSwipeTabs";
import { findLanguage, languageLabel } from "@/lib/languages";
import type {
  GenerateRequest,
  OptimizationLevel,
  RunResult,
  TranslateRequest,
  TranslateResult,
  TranslationStyle,
} from "@/lib/types";

const DEFAULT_CODE = findLanguage("python")!.sampleCode;

type Mode = "run" | "translate" | "generate" | "decompile";
type Theme = "dark" | "light";

const MODE_ORDER: readonly Mode[] = ["run", "translate", "generate", "decompile"];

interface RunFileState {
  id: string;
  name: string;
  code: string;
}

let fileIdCounter = 0;
const nextFileId = () => `f${++fileIdCounter}-${Date.now().toString(36)}`;

export default function Home() {
  const [mode, setMode] = useState<Mode>("run");
  const [direction, setDirection] = useState<"left" | "right">("right");
  const [theme, setTheme] = useState<Theme>("dark");

  const changeMode = useCallback((next: Mode) => {
    setMode((prev) => {
      if (next === prev) return prev;
      setDirection(MODE_ORDER.indexOf(next) > MODE_ORDER.indexOf(prev) ? "right" : "left");
      return next;
    });
  }, []);

  const swipeRef = useSwipeTabs(MODE_ORDER, mode, changeMode);

  const [runLanguage, setRunLanguage] = useState("python");
  const [runFiles, setRunFiles] = useState<RunFileState[]>([
    { id: "entry", name: findLanguage("python")!.fileName, code: DEFAULT_CODE },
  ]);
  const [activeFileId, setActiveFileId] = useState("entry");
  const activeFile = runFiles.find((f) => f.id === activeFileId) ?? runFiles[0];
  const runCode = activeFile.code;
  const setRunCode = (code: string) => {
    setRunFiles((files) => files.map((f) => (f.id === activeFile.id ? { ...f, code } : f)));
  };
  const additionalFiles = runFiles.slice(1).map((f) => ({ name: f.name, content: f.code }));
  const [stdin, setStdin] = useState("");
  const [optimizationLevel, setOptimizationLevel] = useState<OptimizationLevel>("-O2");
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);

  const [sourceLanguage, setSourceLanguage] = useState("auto");
  const [targetLanguage, setTargetLanguage] = useState("java");
  const [sourceCode, setSourceCode] = useState(DEFAULT_CODE);
  const [style, setStyle] = useState<TranslationStyle>("idiomatic");
  const [preserveFormatting, setPreserveFormatting] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translateResult, setTranslateResult] = useState<TranslateResult | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);

  const [generatePrompt, setGeneratePrompt] = useState("");
  const [generateLanguage, setGenerateLanguage] = useState("java");
  const [generating, setGenerating] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const [cursor, setCursor] = useState<{ line: number; column: number } | undefined>();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const handleRun = useCallback(async () => {
    setRunning(true);
    setRunResult(null);
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: runLanguage,
          code: runFiles[0].code,
          stdin,
          optimizationLevel,
          additionalFiles,
        }),
      });
      const data = await res.json();
      setRunResult(data);
    } catch (err) {
      setRunResult({
        success: false,
        stdout: "",
        stderr: "",
        statusDescription: "Network error",
        exitCode: null,
        elapsedMs: 0,
        languageUsed: runLanguage,
        error: err instanceof Error ? err.message : "Network error running code.",
      });
    } finally {
      setRunning(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runLanguage, runFiles, stdin, optimizationLevel]);

  const handleTranslate = useCallback(async () => {
    setTranslating(true);
    setTranslateResult(null);
    setTranslateError(null);
    try {
      const body: TranslateRequest = { sourceCode, sourceLanguage, targetLanguage, style, preserveFormatting };
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setTranslateError(data.error ?? "Translation failed.");
      } else {
        setTranslateResult(data);
      }
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : "Network error translating code.");
    } finally {
      setTranslating(false);
    }
  }, [sourceCode, sourceLanguage, targetLanguage, style, preserveFormatting]);

  const handleGenerate = useCallback(async () => {
    setGenerating(true);
    setGeneratedCode(null);
    setGenerateError(null);
    try {
      const body: GenerateRequest = { prompt: generatePrompt, language: generateLanguage };
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenerateError(data.error ?? "Generation failed.");
      } else {
        setGeneratedCode(data.code);
      }
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : "Network error generating code.");
    } finally {
      setGenerating(false);
    }
  }, [generatePrompt, generateLanguage]);

  const handleGenerateCopy = () => {
    if (generatedCode) {
      navigator.clipboard.writeText(generatedCode);
    }
  };

  const handleGenerateDownload = () => {
    if (!generatedCode) return;
    downloadText(findLanguage(generateLanguage)?.fileName ?? "generated.txt", generatedCode);
  };

  const handleOpenGeneratedInRun = () => {
    if (!generatedCode) return;
    const entryId = "entry";
    setRunLanguage(generateLanguage);
    setRunFiles([{ id: entryId, name: findLanguage(generateLanguage)?.fileName ?? "main.txt", code: generatedCode }]);
    setActiveFileId(entryId);
    changeMode("run");
  };

  const handleRunLanguageChange = (id: string) => {
    const entry = runFiles[0];
    const prevSample = findLanguage(runLanguage)?.sampleCode;
    const isUnmodified = entry.code.trim() === "" || entry.code === prevSample;
    const newMeta = findLanguage(id);
    setRunLanguage(id);
    setRunFiles((files) =>
      files.map((f, i) =>
        i === 0
          ? { ...f, name: newMeta?.fileName ?? f.name, code: isUnmodified ? (newMeta?.sampleCode ?? f.code) : f.code }
          : f
      )
    );
  };

  const handleRunUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setRunCode(String(reader.result ?? ""));
    reader.readAsText(file);
  };

  const handleFileAdd = () => {
    const ext = findLanguage(runLanguage)?.fileName.split(".").pop() ?? "txt";
    const id = nextFileId();
    setRunFiles((files) => [...files, { id, name: `file${files.length}.${ext}`, code: "" }]);
    setActiveFileId(id);
  };

  const handleFileRename = (id: string) => {
    const file = runFiles.find((f) => f.id === id);
    if (!file) return;
    const name = window.prompt("Rename file", file.name);
    if (!name || !name.trim()) return;
    setRunFiles((files) => files.map((f) => (f.id === id ? { ...f, name: name.trim() } : f)));
  };

  const handleFileDelete = (id: string) => {
    if (runFiles.length <= 1) return;
    const idx = runFiles.findIndex((f) => f.id === id);
    const next = runFiles.filter((f) => f.id !== id);
    setRunFiles(next);
    if (activeFileId === id) {
      setActiveFileId(next[Math.max(0, idx - 1)].id);
    }
  };

  const [decompiling, setDecompiling] = useState(false);
  const [decompiledFileName, setDecompiledFileName] = useState<string | null>(null);
  const [decompiledSource, setDecompiledSource] = useState<string | null>(null);
  const [decompileError, setDecompileError] = useState<string | null>(null);

  const handleDecompile = async (file: File) => {
    setDecompiling(true);
    setDecompiledSource(null);
    setDecompileError(null);
    try {
      const buffer = await file.arrayBuffer();
      let binary = "";
      for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
      const contentBase64 = btoa(binary);
      const res = await fetch("/api/decompile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, contentBase64 }),
      });
      const data = await res.json();
      if (data.source) {
        setDecompiledFileName(file.name);
        setDecompiledSource(data.source);
      } else {
        setDecompileError(data.error ?? "Decompilation failed.");
      }
    } catch (err) {
      setDecompileError(err instanceof Error ? err.message : "Network error decompiling file.");
    } finally {
      setDecompiling(false);
    }
  };

  const handleDecompileCopy = () => {
    if (decompiledSource) {
      navigator.clipboard.writeText(decompiledSource);
    }
  };

  const handleDecompileDownload = () => {
    if (!decompiledSource) return;
    downloadText((decompiledFileName ?? "Decompiled").replace(/\.class$/, "") + ".java", decompiledSource);
  };

  const handleOpenDecompiledInRun = () => {
    if (!decompiledSource) return;
    const id = nextFileId();
    const name = (decompiledFileName ?? "Main.class").replace(/\.class$/, "") + ".java";
    setRunLanguage("java");
    setRunFiles([{ id, name, code: decompiledSource }]);
    setActiveFileId(id);
    changeMode("run");
  };

  const handleTranslateUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setSourceCode(String(reader.result ?? ""));
    reader.readAsText(file);
  };

  const downloadText = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunDownload = () => {
    downloadText(activeFile.name, runCode);
  };

  const handleTranslateDownload = () => {
    if (!translateResult?.translatedCode) return;
    downloadText(findLanguage(targetLanguage)?.fileName ?? "translated.txt", translateResult.translatedCode);
  };

  const handleTranslateCopy = () => {
    if (translateResult?.translatedCode) {
      navigator.clipboard.writeText(translateResult.translatedCode);
    }
  };

  const editorTheme = theme === "dark" ? "vs-dark" : "light";
  const activeLanguageLabel =
    mode === "run"
      ? languageLabel(runLanguage)
      : mode === "translate"
        ? languageLabel(sourceLanguage)
        : mode === "generate"
          ? languageLabel(generateLanguage)
          : "Java";

  return (
    <div className="flex h-screen flex-col">
      <TopNav
        mode={mode}
        onModeChange={changeMode}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
      />
      <main ref={swipeRef} className="flex-1 overflow-hidden">
        <div key={mode} className={`h-full ${direction === "right" ? "tab-panel-enter-right" : "tab-panel-enter-left"}`}>
          {mode === "run" && (
            <RunPanel
              language={runLanguage}
              onLanguageChange={handleRunLanguageChange}
              code={runCode}
              onCodeChange={setRunCode}
              stdin={stdin}
              onStdinChange={setStdin}
              optimizationLevel={optimizationLevel}
              onOptimizationLevelChange={setOptimizationLevel}
              onRun={handleRun}
              running={running}
              result={runResult}
              editorTheme={editorTheme}
              onCursorChange={setCursor}
              onUpload={handleRunUpload}
              onDownload={handleRunDownload}
              files={runFiles}
              activeFileId={activeFile.id}
              onFileSelect={setActiveFileId}
              onFileAdd={handleFileAdd}
              onFileRename={handleFileRename}
              onFileDelete={handleFileDelete}
              additionalFiles={additionalFiles}
              entryCode={runFiles[0].code}
            />
          )}
          {mode === "translate" && (
            <TranslatePanel
              sourceLanguage={sourceLanguage}
              onSourceLanguageChange={setSourceLanguage}
              targetLanguage={targetLanguage}
              onTargetLanguageChange={setTargetLanguage}
              sourceCode={sourceCode}
              onSourceCodeChange={setSourceCode}
              style={style}
              onStyleChange={setStyle}
              preserveFormatting={preserveFormatting}
              onPreserveFormattingChange={setPreserveFormatting}
              onTranslate={handleTranslate}
              translating={translating}
              result={translateResult}
              error={translateError}
              editorTheme={editorTheme}
              onCursorChange={setCursor}
              onUpload={handleTranslateUpload}
              onDownload={handleTranslateDownload}
              onCopy={handleTranslateCopy}
            />
          )}
          {mode === "generate" && (
            <GeneratePanel
              prompt={generatePrompt}
              onPromptChange={setGeneratePrompt}
              language={generateLanguage}
              onLanguageChange={setGenerateLanguage}
              onGenerate={handleGenerate}
              generating={generating}
              code={generatedCode}
              error={generateError}
              editorTheme={editorTheme}
              onCopy={handleGenerateCopy}
              onDownload={handleGenerateDownload}
              onOpenInRun={handleOpenGeneratedInRun}
            />
          )}
          {mode === "decompile" && (
            <DecompilePanel
              onUpload={handleDecompile}
              decompiling={decompiling}
              fileName={decompiledFileName}
              source={decompiledSource}
              error={decompileError}
              editorTheme={editorTheme}
              onCopy={handleDecompileCopy}
              onDownload={handleDecompileDownload}
              onOpenInRun={handleOpenDecompiledInRun}
            />
          )}
        </div>
      </main>
      <StatusBar language={activeLanguageLabel} cursor={cursor} theme={theme} />
    </div>
  );
}
