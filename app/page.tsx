"use client";

import { useCallback, useEffect, useState } from "react";
import TopNav from "@/components/layout/TopNav";
import StatusBar from "@/components/layout/StatusBar";
import RunPanel from "@/components/run/RunPanel";
import TranslatePanel from "@/components/translate/TranslatePanel";
import GeneratePanel from "@/components/generate/GeneratePanel";
import { useSwipeTabs } from "@/hooks/useSwipeTabs";
import { findLanguage, languageLabel } from "@/lib/languages";
import type { GenerateRequest, RunResult, TranslateRequest, TranslateResult, TranslationStyle } from "@/lib/types";

const DEFAULT_CODE = findLanguage("python")!.sampleCode;

type Mode = "run" | "translate" | "generate";
type Theme = "dark" | "light";

const MODE_ORDER: readonly Mode[] = ["run", "translate", "generate"];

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
  const [runCode, setRunCode] = useState(DEFAULT_CODE);
  const [stdin, setStdin] = useState("");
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
        body: JSON.stringify({ language: runLanguage, code: runCode, stdin }),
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
  }, [runLanguage, runCode, stdin]);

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
    setRunLanguage(generateLanguage);
    setRunCode(generatedCode);
    changeMode("run");
  };

  const handleRunLanguageChange = (id: string) => {
    const prevSample = findLanguage(runLanguage)?.sampleCode;
    const isUnmodified = runCode.trim() === "" || runCode === prevSample;
    setRunLanguage(id);
    if (isUnmodified) {
      setRunCode(findLanguage(id)?.sampleCode ?? "");
    }
  };

  const handleRunUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setRunCode(String(reader.result ?? ""));
    reader.readAsText(file);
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
    downloadText(findLanguage(runLanguage)?.fileName ?? "code.txt", runCode);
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
        : languageLabel(generateLanguage);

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
              onRun={handleRun}
              running={running}
              result={runResult}
              editorTheme={editorTheme}
              onCursorChange={setCursor}
              onUpload={handleRunUpload}
              onDownload={handleRunDownload}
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
        </div>
      </main>
      <StatusBar language={activeLanguageLabel} cursor={cursor} theme={theme} />
    </div>
  );
}
