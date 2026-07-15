"use client";

type Mode = "run" | "translate" | "generate" | "decompile";
type Theme = "dark" | "light";

interface TopNavProps {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

const TABS: { id: Mode; label: string }[] = [
  { id: "run", label: "Compile & Run" },
  { id: "translate", label: "Translate" },
  { id: "generate", label: "Generate" },
  { id: "decompile", label: "Decompile" },
];

export default function TopNav({ mode, onModeChange, theme, onToggleTheme }: TopNavProps) {
  return (
    <header className="flex shrink-0 items-center justify-between border-b border-panel-border bg-panel/80 px-4 py-2 backdrop-blur-sm">
      <div className="flex items-center gap-6">
        <span className="text-base font-semibold tracking-tight">
          Code
          <span className="bg-gradient-to-r from-accent to-accent-2 bg-clip-text text-transparent">Morph</span>
        </span>
        <nav className="flex items-center gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onModeChange(tab.id)}
              className={`relative rounded px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
                mode === tab.id
                  ? "bg-gradient-to-r from-accent to-accent-2 text-white shadow-[0_0_16px_var(--glow-accent)]"
                  : "text-foreground/70 hover:bg-panel-border hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="hidden items-center gap-1.5 sm:flex">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onModeChange(tab.id)}
              aria-label={`Go to ${tab.label}`}
              className="p-1"
            >
              <span
                className={`block h-1.5 w-1.5 rounded-full transition-all duration-200 ${
                  mode === tab.id ? "live-dot bg-accent" : "bg-panel-border hover:bg-foreground/40"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3 text-sm text-foreground/60">
        <button
          onClick={onToggleTheme}
          className="rounded px-2 py-1 transition-colors hover:bg-panel-border"
          title="Toggle theme"
        >
          {theme === "dark" ? "🌙 Dark" : "☀️ Light"}
        </button>
      </div>
    </header>
  );
}
