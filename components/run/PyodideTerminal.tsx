"use client";

import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import type { RunFile } from "@/lib/types";

const THEMES = {
  dark: { background: "#0b0d14", foreground: "#e8f1ff", cursor: "#22d3ee" },
  light: { background: "#ffffff", foreground: "#171717", cursor: "#171717" },
};

// data[0]: 0 = idle, 1 = worker blocked awaiting a line, 2 = main thread wrote a line + length
const CONTROL_STATE = 0;
const CONTROL_LENGTH = 1;

type LiveStatus = "idle" | "running" | "exited" | "error";

interface PyodideTerminalProps {
  code: string;
  files?: RunFile[];
  runSignal: number;
  theme: "dark" | "light";
  onStatus?: (status: LiveStatus) => void;
  onError?: (stderrText: string) => void;
}

// Runs Python fully client-side via Pyodide (WebAssembly CPython) — no server, works identically
// on the deployed site as it does locally. Genuine blocking input() support requires the worker
// (see public/pyodide-worker.js) plus cross-origin isolation (headers in next.config.ts).
export default function PyodideTerminal({ code, files, runSignal, theme, onStatus, onError }: PyodideTerminalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const lineBufferRef = useRef("");
  const stderrBufferRef = useRef("");
  const awaitingInputRef = useRef(false);
  const controlRef = useRef<Int32Array | null>(null);
  const dataRef = useRef<Uint8Array | null>(null);
  const readyRef = useRef(false);
  const pendingRunRef = useRef<{ code: string; files?: RunFile[] } | null>(null);
  const isolationErrorRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const term = new Terminal({
      convertEol: true,
      fontSize: 14,
      fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
      theme: THEMES[theme],
      cursorBlink: true,
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(containerRef.current);
    fit.fit();
    termRef.current = term;

    if (typeof SharedArrayBuffer === "undefined" || !window.crossOriginIsolated) {
      isolationErrorRef.current = true;
      term.writeln(
        "\x1b[31mThis browser tab isn't cross-origin isolated, so live Python input can't run here.\x1b[0m"
      );
      term.writeln("Try a hard refresh, or use a normal (non-embedded) browser tab.");
      return () => {
        term.dispose();
        termRef.current = null;
      };
    }

    term.writeln("Click \x1b[1mRun\x1b[0m to start a live Python session (runs entirely in your browser).");

    const controlSAB = new SharedArrayBuffer(8);
    const dataSAB = new SharedArrayBuffer(65536);
    controlRef.current = new Int32Array(controlSAB);
    dataRef.current = new Uint8Array(dataSAB);

    const worker = new Worker("/pyodide-worker.js");
    workerRef.current = worker;
    worker.postMessage({ type: "init", controlSAB, dataSAB });

    worker.onmessage = (event) => {
      const msg = event.data;
      if (msg.type === "ready") {
        readyRef.current = true;
        if (pendingRunRef.current !== null) {
          worker.postMessage({ type: "run", ...pendingRunRef.current });
          pendingRunRef.current = null;
        }
      } else if (msg.type === "stdout") {
        term.write(msg.data);
      } else if (msg.type === "stderr") {
        term.write(`\x1b[31m${msg.data}\x1b[0m`);
        stderrBufferRef.current += msg.data;
      } else if (msg.type === "stdin-request") {
        awaitingInputRef.current = true;
      } else if (msg.type === "error") {
        term.write(`\r\n\x1b[31m[error] ${msg.message}\x1b[0m\r\n`);
        onStatus?.("error");
      } else if (msg.type === "exit") {
        term.write(`\r\n\x1b[2m[process exited with code ${msg.code}]\x1b[0m\r\n`);
        onStatus?.("exited");
        if (msg.code !== 0 && stderrBufferRef.current.trim()) {
          onError?.(stderrBufferRef.current);
        }
      }
    };

    const handleResize = () => fit.fit();
    window.addEventListener("resize", handleResize);

    const dataDisposable = term.onData((data) => {
      if (data === "\r") {
        term.write("\r\n");
        if (awaitingInputRef.current && controlRef.current && dataRef.current) {
          const bytes = new TextEncoder().encode(lineBufferRef.current);
          dataRef.current.set(bytes, 0);
          Atomics.store(controlRef.current, CONTROL_LENGTH, bytes.length);
          Atomics.store(controlRef.current, CONTROL_STATE, 2);
          Atomics.notify(controlRef.current, CONTROL_STATE, 1);
          awaitingInputRef.current = false;
        }
        lineBufferRef.current = "";
      } else if (data === "\x7f") {
        if (lineBufferRef.current.length > 0) {
          lineBufferRef.current = lineBufferRef.current.slice(0, -1);
          term.write("\b \b");
        }
      } else if (data >= " " || data === "\t") {
        lineBufferRef.current += data;
        term.write(data);
      }
    });

    return () => {
      window.removeEventListener("resize", handleResize);
      dataDisposable.dispose();
      worker.terminate();
      workerRef.current = null;
      term.dispose();
      termRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.theme = THEMES[theme];
    }
  }, [theme]);

  useEffect(() => {
    if (runSignal === 0) return;
    const term = termRef.current;
    if (!term || isolationErrorRef.current) return;

    term.reset();
    lineBufferRef.current = "";
    stderrBufferRef.current = "";
    awaitingInputRef.current = false;
    onStatus?.("running");
    term.writeln("\x1b[2m[loading Python runtime the first time can take a few seconds]\x1b[0m");

    if (readyRef.current && workerRef.current) {
      workerRef.current.postMessage({ type: "run", code, files });
    } else {
      pendingRunRef.current = { code, files };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runSignal]);

  return <div ref={containerRef} className="h-full w-full p-2" />;
}
