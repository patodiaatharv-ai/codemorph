"use client";

import type { TranslationStyle } from "@/lib/types";

const STYLES: { id: TranslationStyle; label: string }[] = [
  { id: "idiomatic", label: "Idiomatic (default)" },
  { id: "beginner-friendly", label: "Beginner-friendly" },
  { id: "performance", label: "Performance-focused" },
  { id: "memory-efficient", label: "Memory-efficient" },
  { id: "minimal", label: "Minimal" },
  { id: "verbose-comments", label: "Verbose with comments" },
];

interface TranslationOptionsProps {
  style: TranslationStyle;
  onStyleChange: (s: TranslationStyle) => void;
  preserveFormatting: boolean;
  onPreserveFormattingChange: (v: boolean) => void;
}

export default function TranslationOptions({
  style,
  onStyleChange,
  preserveFormatting,
  onPreserveFormattingChange,
}: TranslationOptionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-sm">
      <label className="flex items-center gap-2">
        <span className="text-foreground/70">Style</span>
        <select
          value={style}
          onChange={(e) => onStyleChange(e.target.value as TranslationStyle)}
          className="rounded border border-panel-border bg-panel px-2 py-1 focus:outline-none focus:ring-1 focus:ring-accent"
        >
          {STYLES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={preserveFormatting}
          onChange={(e) => onPreserveFormattingChange(e.target.checked)}
        />
        <span className="text-foreground/70">Preserve original formatting</span>
      </label>
    </div>
  );
}
