"use client";

import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";

const WS_URL = process.env.NEXT_PUBLIC_LIVE_RUN_WS_URL ?? "ws://localhost:3001";

const THEMES = {
  dark: { background: "#0b0d14", foreground: "#e8f1ff", cursor: "#22d3ee" },
  light: { background: "#ffffff", foreground: "#171717", cursor: "#171717" },
};

type LiveStatus = "idle" | "running" | "exited" | "error";

interface LiveTerminalProps {
  language: "python" | "java";
  code: string;
  runSignal: number;
  theme: "dark" | "light";
  onStatus?: (status: LiveStatus) => void;
  onError?: (stderrText: string) => void;
}

export default function LiveTerminal({ language, code, runSignal, theme, onStatus, onError }: LiveTerminalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const lineBufferRef = useRef("");
  const stderrBufferRef = useRef("");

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
    term.writeln("Select \x1b[1mPython\x1b[0m or \x1b[1mJava\x1b[0m and click Run to start a live session.");

    const handleResize = () => fit.fit();
    window.addEventListener("resize", handleResize);

    const dataDisposable = term.onData((data) => {
      if (data === "\r") {
        term.write("\r\n");
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "stdin", data: lineBufferRef.current }));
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
    if (!term) return;

    wsRef.current?.close();
    term.reset();
    lineBufferRef.current = "";
    stderrBufferRef.current = "";
    onStatus?.("running");

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: "start", language, code }));
    };
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "stdout" || msg.type === "stderr") {
        term.write(msg.data);
        if (msg.type === "stderr") {
          stderrBufferRef.current += msg.data;
        }
      } else if (msg.type === "error") {
        term.write(`\r\n\x1b[31m[error] ${msg.message}\x1b[0m\r\n`);
        onStatus?.("error");
      } else if (msg.type === "exit") {
        term.write(
          `\r\n\x1b[2m[process exited with code ${msg.code ?? "?"}${msg.signal ? `, signal ${msg.signal}` : ""}]\x1b[0m\r\n`
        );
        onStatus?.("exited");
        if (msg.code !== 0 && stderrBufferRef.current.trim()) {
          onError?.(stderrBufferRef.current);
        }
      }
    };
    ws.onerror = () => {
      term.write(`\r\n\x1b[31m[error] Could not reach the live execution server (is it running?)\x1b[0m\r\n`);
      onStatus?.("error");
    };

    return () => {
      ws.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runSignal]);

  return <div ref={containerRef} className="h-full w-full p-2" />;
}
