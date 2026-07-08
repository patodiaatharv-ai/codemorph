"use client";

import { useEffect, useRef } from "react";
import Editor, { Monaco, OnMount } from "@monaco-editor/react";

type EditorInstance = Parameters<OnMount>[0];

export interface CodeEditorMarker {
  line: number;
  column?: number;
  endColumn?: number;
  message: string;
}

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: string;
  readOnly?: boolean;
  theme?: "vs-dark" | "light";
  onRunShortcut?: () => void;
  onTranslateShortcut?: () => void;
  onCursorChange?: (pos: { line: number; column: number }) => void;
  markers?: CodeEditorMarker[];
}

export default function CodeEditor({
  value,
  onChange,
  language,
  readOnly,
  theme = "vs-dark",
  onRunShortcut,
  onTranslateShortcut,
  onCursorChange,
  markers,
}: CodeEditorProps) {
  const monacoRef = useRef<Monaco | null>(null);
  const editorRef = useRef<EditorInstance | null>(null);

  const handleBeforeMount = (monaco: Monaco) => {
    monaco.editor.defineTheme("codemorph-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "comment", foreground: "5b6472", fontStyle: "italic" },
        { token: "keyword", foreground: "a855f7" },
        { token: "string", foreground: "22d3ee" },
        { token: "number", foreground: "f472b6" },
        { token: "type", foreground: "60a5fa" },
        { token: "identifier.function", foreground: "e0e7ff" },
      ],
      colors: {
        "editor.background": "#0b0d14",
        "editor.lineHighlightBackground": "#12141f",
        "editorCursor.foreground": "#22d3ee",
        "editorLineNumber.foreground": "#3a4152",
        "editorLineNumber.activeForeground": "#22d3ee",
        "editor.selectionBackground": "#22d3ee33",
        "editorIndentGuide.background": "#1c2130",
      },
    });
  };

  const handleMount: OnMount = (editor, monaco) => {
    monacoRef.current = monaco;
    editorRef.current = editor;

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      onRunShortcut?.();
    });
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyT, () => {
      onTranslateShortcut?.();
    });
    editor.onDidChangeCursorPosition((e) => {
      onCursorChange?.({ line: e.position.lineNumber, column: e.position.column });
    });
  };

  useEffect(() => {
    const monaco = monacoRef.current;
    const model = editorRef.current?.getModel();
    if (!monaco || !model) return;

    monaco.editor.setModelMarkers(
      model,
      "codemorph",
      (markers ?? []).map((m) => ({
        severity: monaco.MarkerSeverity.Error,
        startLineNumber: m.line,
        endLineNumber: m.line,
        startColumn: m.column ?? 1,
        endColumn: m.endColumn ?? model.getLineMaxColumn(m.line),
        message: m.message,
      }))
    );
  }, [markers]);

  return (
    <Editor
      height="100%"
      language={language}
      value={value}
      onChange={(v) => onChange(v ?? "")}
      theme={theme === "vs-dark" ? "codemorph-dark" : "light"}
      beforeMount={handleBeforeMount}
      onMount={handleMount}
      options={{
        readOnly,
        minimap: { enabled: true },
        fontSize: 14,
        fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
        automaticLayout: true,
        scrollBeyondLastLine: false,
        wordWrap: "on",
        folding: true,
        bracketPairColorization: { enabled: true },
        smoothScrolling: true,
        // Prefer showing hover tooltips (error squiggly messages) below the line instead of
        // above — near the top of the file there's no room above the editor's own viewport,
        // so "above" placement renders behind the toolbar above the editor and is unreadable.
        hover: { above: false },
      }}
    />
  );
}
