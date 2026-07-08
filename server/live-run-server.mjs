// Live/interactive code execution over WebSocket, for BlueJ-style stdin (type input while
// the program runs) — something a stateless REST judge API (Judge0) fundamentally can't do.
//
// SECURITY NOTE: this spawns python/javac/java as direct local subprocesses with NO sandboxing
// (no container, no seccomp, no resource isolation beyond a wall-clock timeout). That mirrors
// how a local IDE like BlueJ runs code — appropriate for a personal local dev tool, NOT for a
// multi-tenant or publicly deployed service. Do not expose this server to untrusted clients.

import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WebSocketServer } from "ws";

const PORT = Number(process.env.LIVE_RUN_WS_PORT ?? 3001);
const TIMEOUT_MS = 60_000;
const SUPPORTED_LANGUAGES = new Set(["python", "java"]);

function detectJavaClassName(code) {
  const match = code.match(/\bpublic\s+(?:(?:final|abstract|strictfp)\s+)*class\s+([A-Za-z_$][A-Za-z0-9_$]*)/);
  return match ? match[1] : "Main";
}

class Session {
  constructor(ws) {
    this.ws = ws;
    this.child = null;
    this.compileChild = null;
    this.tempDir = null;
    this.timeoutHandle = null;
    // Lines typed while javac/java is still starting up (compiling, JVM boot) would otherwise
    // be silently dropped since there's no child.stdin to write to yet. Queue and flush them
    // once the real process is spawned.
    this.pendingStdin = [];
  }

  send(message) {
    if (this.ws.readyState === this.ws.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  async cleanup() {
    clearTimeout(this.timeoutHandle);
    this.timeoutHandle = null;
    if (this.compileChild && !this.compileChild.killed) {
      this.compileChild.kill("SIGKILL");
    }
    this.compileChild = null;
    if (this.child && !this.child.killed) {
      this.child.kill("SIGKILL");
    }
    this.child = null;
    this.pendingStdin = [];
    if (this.tempDir) {
      const dir = this.tempDir;
      this.tempDir = null;
      await rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  }

  async start(language, code) {
    await this.cleanup();

    if (!SUPPORTED_LANGUAGES.has(language)) {
      this.send({ type: "error", message: `Live execution isn't supported for "${language}".` });
      return;
    }
    if (typeof code !== "string" || !code.trim()) {
      this.send({ type: "error", message: "No code to run." });
      return;
    }

    this.tempDir = await mkdtemp(join(tmpdir(), "codemorph-live-"));

    try {
      if (language === "python") {
        const file = join(this.tempDir, "main.py");
        await writeFile(file, code, "utf-8");
        this.spawnChild("python", ["-u", file]);
      } else {
        const className = detectJavaClassName(code);
        const file = join(this.tempDir, `${className}.java`);
        await writeFile(file, code, "utf-8");

        const compile = spawn("javac", [`${className}.java`], { cwd: this.tempDir });
        this.compileChild = compile;
        let compileStderr = "";
        compile.stderr.on("data", (chunk) => (compileStderr += chunk.toString("utf-8")));
        compile.on("error", (err) => this.send({ type: "error", message: `Failed to start javac: ${err.message}` }));
        compile.on("exit", (compileCode) => {
          // A newer start() call already superseded this compile — ignore the stale callback.
          if (this.compileChild !== compile) return;
          this.compileChild = null;

          if (compileCode !== 0) {
            this.send({ type: "stderr", data: compileStderr });
            this.send({ type: "exit", code: compileCode, signal: null });
            this.cleanup();
            return;
          }
          this.spawnChild("java", ["-cp", this.tempDir, className]);
        });
      }
    } catch (err) {
      this.send({ type: "error", message: err instanceof Error ? err.message : String(err) });
      await this.cleanup();
    }
  }

  spawnChild(command, args) {
    const child = spawn(command, args, { cwd: this.tempDir });
    this.child = child;

    if (this.pendingStdin.length > 0) {
      for (const line of this.pendingStdin) {
        child.stdin.write(`${line}\n`);
      }
      this.pendingStdin = [];
    }

    child.stdout.on("data", (chunk) => this.send({ type: "stdout", data: chunk.toString("utf-8") }));
    child.stderr.on("data", (chunk) => this.send({ type: "stderr", data: chunk.toString("utf-8") }));
    child.on("error", (err) => this.send({ type: "error", message: `Failed to start ${command}: ${err.message}` }));
    child.on("exit", (code, signal) => {
      this.send({ type: "exit", code, signal });
      this.cleanup();
    });

    this.timeoutHandle = setTimeout(() => {
      if (this.child === child) {
        this.send({ type: "stderr", data: `\n[Killed: execution exceeded ${TIMEOUT_MS / 1000}s timeout]\n` });
        this.cleanup();
      }
    }, TIMEOUT_MS);
  }

  writeStdin(line) {
    if (this.child && this.child.stdin.writable) {
      this.child.stdin.write(`${line}\n`);
    } else {
      this.pendingStdin.push(line);
    }
  }
}

const wss = new WebSocketServer({ port: PORT });

wss.on("connection", (ws) => {
  const session = new Session(ws);

  ws.on("message", async (raw) => {
    let message;
    try {
      message = JSON.parse(raw.toString());
    } catch {
      session.send({ type: "error", message: "Invalid message." });
      return;
    }

    if (message.type === "start") {
      await session.start(message.language, message.code);
    } else if (message.type === "stdin") {
      session.writeStdin(typeof message.data === "string" ? message.data : "");
    }
  });

  ws.on("close", () => {
    session.cleanup();
  });
});

console.log(`[live-run] WebSocket server listening on ws://localhost:${PORT}`);
