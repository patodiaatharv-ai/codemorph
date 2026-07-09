"use client";

import { useMagnetic } from "@/hooks/useMagnetic";

type Mode = "run" | "translate" | "generate";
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
            <MagneticTabButton key={tab.id} active={mode === tab.id} onClick={() => onModeChange(tab.id)}>
              {tab.label}
            </MagneticTabButton>
          ))}
        </nav>
        <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
          {TABS.map((tab) => (
            <span
              key={tab.id}
              className={`h-1.5 w-1.5 rounded-full transition-all duration-200 ${
                mode === tab.id ? "live-dot bg-accent" : "bg-panel-border"
              }`}
            />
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

function MagneticTabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const { ref, onMouseMove, onMouseLeave } = useMagnetic<HTMLButtonElement>();

  return (
    <button
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      onClick={onClick}
      className={`relative rounded px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
        active
          ? "bg-gradient-to-r from-accent to-accent-2 text-white shadow-[0_0_16px_var(--glow-accent)]"
          : "text-foreground/70 hover:bg-panel-border hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
