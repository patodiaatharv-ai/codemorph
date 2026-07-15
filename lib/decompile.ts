import { spawn } from "node:child_process";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

// CFR (github.com/leibnitz27/cfr, MIT) reconstructs real Java source from bytecode — vendored
// as a single jar in tools/ rather than pulled at runtime, since it needs to survive offline/CI.
// This shells out to a local `java`, same as server/live-run-server.mjs — local-dev-only, not
// available on the public Vercel deployment (serverless functions there have no JDK).
const CFR_JAR = path.join(process.cwd(), "tools", "cfr.jar");

export async function decompileJavaClass(classBytes: Buffer, className: string): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "codemorph-decompile-"));
  const classFile = path.join(dir, `${className}.class`);
  await writeFile(classFile, classBytes);

  try {
    return await new Promise<string>((resolve, reject) => {
      const child = spawn("java", ["-jar", CFR_JAR, classFile, "--silent", "true"]);
      let stdout = "";
      let stderr = "";
      child.stdout.on("data", (d) => (stdout += d));
      child.stderr.on("data", (d) => (stderr += d));
      child.on("error", (err) =>
        reject(new Error(`Could not start java (${err.message}). This feature needs a local JDK on PATH.`))
      );
      child.on("close", (code) => {
        if (stdout.trim()) resolve(stdout);
        else reject(new Error(stderr.trim() || `CFR exited with code ${code}.`));
      });
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
