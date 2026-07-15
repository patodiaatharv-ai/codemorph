// Runs Python entirely client-side via Pyodide (CPython compiled to WebAssembly). Lives in a
// Worker because genuinely-blocking interactive input() requires Atomics.wait, which browsers
// only permit off the main thread. The main thread (PyodideTerminal.tsx) shares two
// SharedArrayBuffers with this worker: `control` (a 2-slot Int32Array used as a tiny futex) and
// `data` (raw bytes for whatever line the user typed).
//
// Protocol:
//   control[0]: 0 = idle, 1 = worker is blocked waiting for a line, 2 = main thread wrote a line
//   control[1]: byte length of the line currently sitting in `data`
importScripts("https://cdn.jsdelivr.net/pyodide/v0.28.1/full/pyodide.js");

let pyodideReadyPromise = null;
let controlView = null;
let dataView = null;

async function getPyodide() {
  if (!pyodideReadyPromise) {
    pyodideReadyPromise = loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.28.1/full/" });
  }
  return pyodideReadyPromise;
}

function syncStdin() {
  Atomics.store(controlView, 0, 1);
  postMessage({ type: "stdin-request" });
  Atomics.wait(controlView, 0, 1);
  const length = Atomics.load(controlView, 1);
  const bytes = new Uint8Array(dataView.buffer, 0, length);
  const text = new TextDecoder().decode(bytes);
  Atomics.store(controlView, 0, 0);
  return text;
}

self.onmessage = async (event) => {
  const msg = event.data;

  if (msg.type === "init") {
    controlView = new Int32Array(msg.controlSAB);
    dataView = new Uint8Array(msg.dataSAB);
    try {
      const pyodide = await getPyodide();
      pyodide.setStdin({ stdin: syncStdin, isatty: true });
      pyodide.setStdout({ batched: (text) => postMessage({ type: "stdout", data: text + "\n" }) });
      pyodide.setStderr({ batched: (text) => postMessage({ type: "stderr", data: text + "\n" }) });
      postMessage({ type: "ready" });
    } catch (err) {
      postMessage({ type: "error", message: String(err) });
    }
    return;
  }

  if (msg.type === "run") {
    try {
      const pyodide = await getPyodide();
      for (const file of msg.files ?? []) {
        if (file.name.trim()) pyodide.FS.writeFile(file.name, file.content);
      }
      await pyodide.loadPackagesFromImports(msg.code).catch(() => {});
      await pyodide.runPythonAsync(msg.code);
      postMessage({ type: "exit", code: 0 });
    } catch (err) {
      postMessage({ type: "stderr", data: String(err?.message ?? err) + "\n" });
      postMessage({ type: "exit", code: 1 });
    }
    return;
  }
};
