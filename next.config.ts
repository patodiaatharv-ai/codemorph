import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cross-origin isolation is required for SharedArrayBuffer + Atomics.wait, which is how the
  // Pyodide worker (components/run/PyodideTerminal.tsx) blocks synchronously on Python's
  // input() without a server — the same mechanism Pyodide's own official browser console uses.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
        ],
      },
    ];
  },
};

export default nextConfig;
