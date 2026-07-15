import OpenAI from "openai";
import { executeCode } from "./judge0";
import { findLanguage } from "./languages";
import type {
  ExplainErrorRequest,
  ExplainErrorResult,
  GenerateRequest,
  GenerateResult,
  RunResult,
  TranslateRequest,
  TranslateResult,
} from "./types";

const ANALYSIS_TOOL_NAME = "emit_translation_analysis";

// Pinning specific free model slugs is fragile: OpenRouter deprecates/paywalls them without
// notice. "openrouter/free" is OpenRouter's own auto-router across free models that support
// the request's required features (tool calling here), so it dodges stale-slug 404s.
// It's still rate-limited upstream (20 req/min, 50 req/day) — the fallback list gives a second try.
const PRIMARY_MODEL = process.env.OPENROUTER_MODEL ?? "openrouter/free";
// Give the auto-router two attempts (each request can route to a different underlying free
// model), plus a second pass if a custom OPENROUTER_MODEL override was set and fails.
const CANDIDATE_MODELS = [PRIMARY_MODEL, "openrouter/free"];

let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!client) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error("OPENROUTER_API_KEY is not set. Add it to .env.local.");
    }
    client = new OpenAI({
      apiKey,
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "CodeMorph",
      },
    });
  }
  return client;
}

const STYLE_INSTRUCTIONS: Record<string, string> = {
  idiomatic:
    "Prioritize idiomatic, conventional code for the target language, written as an experienced developer would write it.",
  "beginner-friendly":
    "Write clear, simple, well-commented code that is approachable to someone learning the target language.",
  performance:
    "Optimize the translated code for runtime performance, using target-language-appropriate performance techniques.",
  "memory-efficient":
    "Optimize the translated code for low memory usage, being explicit about allocation/ownership where the target language requires it.",
  minimal: "Produce the most minimal, terse, correct translation with no extra comments or abstractions.",
  "verbose-comments": "Produce a verbose translation with thorough explanatory comments throughout the code.",
};

async function createChatCompletionWithFallback(
  openai: OpenAI,
  options: Omit<OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming, "model">
) {
  let lastError: unknown;
  for (const model of CANDIDATE_MODELS) {
    try {
      const completion = await openai.chat.completions.create({ model, max_tokens: 6000, ...options });
      // The model got cut off mid-generation: the output is likely truncated/invalid. Try next.
      if (completion.choices[0]?.finish_reason === "length") {
        lastError = new Error("Model response was truncated before completing.");
        continue;
      }
      return completion;
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      // Rate limited, provider unavailable, or the model slug is stale/deprecated: try next.
      if (status === 429 || status === 503 || status === 404) {
        continue;
      }
      throw err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("All translation models are currently rate-limited. Please try again shortly.");
}

function extractCodeBlock(content: string): string {
  const fenced = content.match(/```(?:[\w+-]*\n)?([\s\S]*?)```/);
  return (fenced ? fenced[1] : content).trim();
}

interface TranslationStep {
  compatible: boolean;
  translatedCode?: string;
  incompatibilityReason?: string;
}

// Step 1: ask for ONLY the translated code (or a plain incompatibility line) as free text.
// A single-purpose plain-text task is far more reliable with weak/free models than asking
// them to also fill out a large structured object in the same turn.
async function translateOnly(openai: OpenAI, req: TranslateRequest): Promise<TranslationStep> {
  const styleInstruction = STYLE_INSTRUCTIONS[req.style] ?? STYLE_INSTRUCTIONS.idiomatic;
  const sourceLangText =
    req.sourceLanguage === "auto" ? "an unspecified language (detect it first)" : req.sourceLanguage;

  const systemPrompt = `You are an expert polyglot software engineer performing source-to-source code translation.
Translate the user's code from ${sourceLangText} to ${req.targetLanguage}.

Rules:
- Preserve program logic, control flow, and behavior exactly. This is a functional translation, not a rewrite.
- Do NOT do a mechanical, line-by-line syntax swap. Use idioms, standard library, and conventions native to ${req.targetLanguage}.
- ${styleInstruction}
- ${
    req.preserveFormatting
      ? "Preserve the original code's structural formatting/organization where reasonably possible."
      : "Reformat freely to match target language conventions."
  }
- If the source uses a feature with no faithful equivalent in the target language (e.g. manual memory management translated to a garbage-collected language, unsafe pointer arithmetic, language-specific concurrency primitives), do not silently drop or fake it: translate as faithfully as possible anyway and approximate the gap. Only refuse if no reasonable translation exists at all.
- The translated code must actually be in ${req.targetLanguage} and must differ from the source unless the two languages are identical.
- The translated code must be syntactically complete and valid on its own. If ${req.targetLanguage} requires an explicit program entry point (e.g. a main function/method, unlike Python/Ruby/JavaScript-at-top-level scripts), EVERY top-level executable statement from the source — including loops, prints, and function calls made outside any function — must be placed inside that entry point. Never leave executable statements as loose members of a class or outside any function body.

Output format — respond with ONLY ONE of the following, nothing else:
1. If translation is possible: a single fenced code block containing just the translated code, e.g.
\`\`\`
<translated code here>
\`\`\`
2. If translation is truly impossible: a single line starting with exactly "INCOMPATIBLE:" followed by a one-sentence reason. Nothing else.`;

  const completion = await createChatCompletionWithFallback(openai, {
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: `Source code:\n\`\`\`\n${req.sourceCode}\n\`\`\`` },
    ],
  });

  const content = completion.choices[0]?.message?.content?.trim();
  if (!content) {
    throw new Error(
      "The AI model returned an empty response. This can happen with lower-quality free models — please try again."
    );
  }

  if (content.startsWith("INCOMPATIBLE:")) {
    return { compatible: false, incompatibilityReason: content.slice("INCOMPATIBLE:".length).trim() };
  }

  const translatedCode = extractCodeBlock(content);

  if (!translatedCode) {
    throw new Error(
      "The AI model did not return any translated code. This can happen with lower-quality free models — please try again."
    );
  }
  if (req.sourceLanguage !== req.targetLanguage && translatedCode === req.sourceCode.trim()) {
    throw new Error(
      "The AI model returned the source code unchanged instead of translating it. This can happen with lower-quality free models — please try again."
    );
  }

  return { compatible: true, translatedCode };
}

const ANALYSIS_PARAMETERS = {
  type: "object",
  properties: {
    detectedLanguage: {
      type: "string",
      description: "Only set when the source language was 'auto': the detected source PROGRAMMING language name.",
    },
    detectedConfidence: {
      type: "number",
      description: "0-100 confidence for the detected language, only set when source was 'auto'.",
    },
    explanation: {
      type: "object",
      properties: {
        summary: { type: "string" },
        changes: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              description: { type: "string" },
            },
            required: ["title", "description"],
          },
        },
        limitations: { type: "array", items: { type: "string" } },
        performanceNotes: { type: "string" },
        syntaxDifferences: { type: "array", items: { type: "string" } },
      },
      required: ["summary", "changes", "limitations", "performanceNotes", "syntaxDifferences"],
    },
    fidelityReport: {
      type: "object",
      properties: {
        score: { type: "number", description: "0-100 semantic equivalence score." },
        notes: {
          type: "array",
          items: {
            type: "object",
            properties: {
              severity: { type: "string", enum: ["info", "warning", "critical"] },
              description: { type: "string" },
            },
            required: ["severity", "description"],
          },
        },
      },
      required: ["score", "notes"],
    },
  },
  required: ["explanation", "fidelityReport"],
} as const;

const ANALYSIS_TOOL: OpenAI.Chat.Completions.ChatCompletionTool = {
  type: "function",
  function: {
    name: ANALYSIS_TOOL_NAME,
    description: "Emit a structured analysis of an already-completed code translation.",
    parameters: ANALYSIS_PARAMETERS,
  },
};

type Analysis = Pick<TranslateResult, "detectedLanguage" | "detectedConfidence" | "explanation" | "fidelityReport">;

function defaultAnalysis(): Analysis {
  return {
    fidelityReport: {
      score: 0,
      notes: [{ severity: "warning", description: "The AI model did not return a fidelity score for this translation." }],
    },
    explanation: {
      summary: "The AI model did not return a detailed explanation for this translation.",
      changes: [],
      limitations: [],
      performanceNotes: "",
      syntaxDifferences: [],
    },
  };
}

// Step 2: given the already-translated code, ask for the explanation + fidelity report.
// Failures here are non-fatal — we already have working code from step 1, so degrade to
// placeholder analysis rather than losing the translation entirely.
async function analyzeTranslation(
  openai: OpenAI,
  req: TranslateRequest,
  translatedCode: string
): Promise<Analysis> {
  try {
    const sourceLangText = req.sourceLanguage === "auto" ? "an unspecified language" : req.sourceLanguage;
    const systemPrompt = `You are reviewing a code translation from ${sourceLangText} to ${req.targetLanguage} for accuracy.
Analyze how faithfully the translated code preserves the original's behavior, note any syntax/semantic differences, and score semantic equivalence 0-100 in fidelityReport.score.${
      req.sourceLanguage === "auto"
        ? " Also identify the source code's programming language and your confidence (0-100)."
        : ""
    }
Always call the ${ANALYSIS_TOOL_NAME} tool exactly once with your full structured result. Never respond with plain text.`;

    const completion = await createChatCompletionWithFallback(openai, {
      tools: [ANALYSIS_TOOL],
      tool_choice: { type: "function", function: { name: ANALYSIS_TOOL_NAME } },
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Original code:\n\`\`\`\n${req.sourceCode}\n\`\`\`\n\nTranslated code:\n\`\`\`\n${translatedCode}\n\`\`\``,
        },
      ],
    });

    const toolCall = completion.choices[0]?.message?.tool_calls?.find(
      (c) => c.type === "function" && c.function.name === ANALYSIS_TOOL_NAME
    );
    if (!toolCall || toolCall.type !== "function") {
      return defaultAnalysis();
    }
    const parsed = JSON.parse(toolCall.function.arguments) as Analysis;
    return {
      detectedLanguage: parsed.detectedLanguage,
      detectedConfidence: parsed.detectedConfidence,
      explanation: parsed.explanation ?? defaultAnalysis().explanation,
      fidelityReport: parsed.fidelityReport ?? defaultAnalysis().fidelityReport,
    };
  } catch {
    return defaultAnalysis();
  }
}

export async function translateCode(req: TranslateRequest): Promise<TranslateResult> {
  const openai = getClient();

  const step1 = await translateOnly(openai, req);

  if (!step1.compatible) {
    return {
      compatible: false,
      incompatibilityReason: step1.incompatibilityReason ?? "The AI model determined this translation is not possible.",
      ...defaultAnalysis(),
    };
  }

  const analysis = await analyzeTranslation(openai, req, step1.translatedCode!);

  return {
    compatible: true,
    translatedCode: step1.translatedCode,
    ...analysis,
  };
}

// A compile error, or a failure with no output at all, is a strong signal the code is broken
// (syntax error / crashed before doing anything) rather than just "needs stdin we didn't give
// it" — e.g. a Scanner-based program failing with no stdin is expected and not a code defect.
function hasSyntaxIssue(result: RunResult): boolean {
  if (result.compileOutput && !result.success) return true;
  if (!result.success && !result.stdout.trim()) {
    const text = (result.stderr || result.error || "").toLowerCase();
    return /syntaxerror|parse error|parseerror|unexpected token|indentationerror|expected/.test(text);
  }
  return false;
}

const GENERATE_MAX_ATTEMPTS = 2;

export async function generateCode(req: GenerateRequest): Promise<GenerateResult> {
  const openai = getClient();
  const canValidate = Boolean(findLanguage(req.language));

  let previousCode: string | null = null;
  let previousIssue: string | null = null;

  for (let attempt = 0; attempt < GENERATE_MAX_ATTEMPTS; attempt++) {
    const systemPrompt =
      previousCode && previousIssue
        ? `You are an expert software engineer. Your previous attempt at the ${req.language} code below failed to compile/run:

\`\`\`
${previousCode}
\`\`\`

Error:
${previousIssue}

Fix the bug and respond with ONLY a single fenced code block containing the complete corrected code. No explanation, no prose.`
        : `You are an expert software engineer. Write complete, correct, idiomatic ${req.language} code that satisfies the user's request.

Rules:
- The code must be complete and runnable on its own (include an entry point / main function if ${req.language} requires one).
- Use idiomatic conventions and standard library for ${req.language}, as an experienced developer would write it.
- The request must be an actual programming task (e.g. "sort a list", "parse a CSV", "a REST endpoint"). If it is NOT asking for code — e.g. it asks for song lyrics, an essay, a story, general chit-chat, or any other non-programming content — do NOT invent an unrelated program to route around this. Instead respond with ONLY a single line starting with exactly "REFUSE:" followed by a one-sentence reason.
- Otherwise, respond with ONLY a single fenced code block containing the code. No explanation, no prose, nothing else.`;

    const completion = await createChatCompletionWithFallback(openai, {
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: req.prompt },
      ],
    });

    const content = completion.choices[0]?.message?.content?.trim();

    if (content?.startsWith("REFUSE:")) {
      throw new Error(
        `This doesn't look like a code request: ${content.slice("REFUSE:".length).trim()}`
      );
    }

    const code = content ? extractCodeBlock(content) : "";
    if (!code) {
      previousIssue = "The AI model did not return any code.";
      continue;
    }

    if (!canValidate) {
      // No local execution backend for this language id — can't validate, return as-is.
      return { code };
    }

    const result = await executeCode(req.language, code, "");
    if (!hasSyntaxIssue(result)) {
      return { code };
    }

    previousCode = code;
    previousIssue = result.compileOutput || result.stderr || result.error || "Unknown error";
  }

  throw new Error(
    `The AI-generated code failed validation after ${GENERATE_MAX_ATTEMPTS} attempts (last issue: ${(previousIssue ?? "unknown").slice(0, 300)}). Please try again or refine your prompt.`
  );
}

export async function explainError(req: ExplainErrorRequest): Promise<ExplainErrorResult> {
  const openai = getClient();

  const systemPrompt = `You are a helpful ${req.language} tutor. The user's code failed with an error. In 1-2 short sentences, explain what's wrong and suggest a concrete one-line fix. Be concise and specific — no headers, no code blocks, no restating the error verbatim.`;

  const completion = await createChatCompletionWithFallback(openai, {
    messages: [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: `Code:\n\`\`\`\n${req.code}\n\`\`\`\n\nError:\n${req.errorMessage}`,
      },
    ],
  });

  const explanation = completion.choices[0]?.message?.content?.trim();
  if (!explanation) {
    throw new Error("The AI model returned an empty response.");
  }

  return { explanation };
}
