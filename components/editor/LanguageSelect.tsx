"use client";

import { LANGUAGES } from "@/lib/languages";

interface LanguageSelectProps {
  value: string;
  onChange: (id: string) => void;
  includeAutoDetect?: boolean;
  label?: string;
}

export default function LanguageSelect({ value, onChange, includeAutoDetect, label }: LanguageSelectProps) {
  return (
    <label className="flex items-center gap-2 text-sm">
      {label && <span className="text-foreground/70">{label}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded border border-panel-border bg-panel px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-accent"
      >
        {includeAutoDetect && <option value="auto">Auto Detect</option>}
        {LANGUAGES.map((l) => (
          <option key={l.id} value={l.id}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  );
}
