export type TranslationStyle =
  | "idiomatic"
  | "beginner-friendly"
  | "performance"
  | "memory-efficient"
  | "minimal"
  | "verbose-comments";

export type OptimizationLevel = "-O0" | "-O1" | "-O2" | "-O3";

export interface RunFile {
  name: string;
  content: string;
}

export interface RunRequest {
  language: string;
  code: string;
  stdin?: string;
  optimizationLevel?: OptimizationLevel;
  // Sibling files alongside the entry file (e.g. a header, a helper module) — extracted next to
  // the entry file before compiling/running so #include / import can see them.
  additionalFiles?: RunFile[];
}

export interface RunResult {
  success: boolean;
  stdout: string;
  stderr: string;
  compileOutput?: string;
  statusDescription: string;
  exitCode: number | null;
  elapsedMs: number;
  execTimeSeconds?: number;
  memoryKb?: number;
  languageUsed: string;
  // Real compiler/runtime identity (e.g. "GCC 14.1.0") — surfaced in the UI as proof this is a
  // genuine compile + native execution, not an LLM guessing at output.
  compilerName?: string;
  error?: string;
}

export interface TranslateRequest {
  sourceCode: string;
  sourceLanguage: string;
  targetLanguage: string;
  style: TranslationStyle;
  preserveFormatting: boolean;
}

export interface TranslationChange {
  title: string;
  description: string;
}

export interface FidelityNote {
  severity: "info" | "warning" | "critical";
  description: string;
}

export interface TranslateResult {
  compatible: boolean;
  incompatibilityReason?: string;
  unsupportedFeatures?: string[];
  detectedLanguage?: string;
  detectedConfidence?: number;
  translatedCode?: string;
  explanation?: {
    summary: string;
    changes: TranslationChange[];
    limitations: string[];
    performanceNotes: string;
    syntaxDifferences: string[];
  };
  fidelityReport?: {
    score: number;
    notes: FidelityNote[];
  };
}

export interface GenerateRequest {
  prompt: string;
  language: string;
}

export interface GenerateResult {
  code: string;
}

export interface ExplainErrorRequest {
  language: string;
  code: string;
  errorMessage: string;
}

export interface ExplainErrorResult {
  explanation: string;
}
