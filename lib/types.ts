export type TranslationStyle =
  | "idiomatic"
  | "beginner-friendly"
  | "performance"
  | "memory-efficient"
  | "minimal"
  | "verbose-comments";

export interface RunRequest {
  language: string;
  code: string;
  stdin?: string;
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
