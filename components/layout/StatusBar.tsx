interface StatusBarProps {
  language: string;
  cursor?: { line: number; column: number };
  theme: string;
}

export default function StatusBar({ language, cursor, theme }: StatusBarProps) {
  return (
    <footer className="flex shrink-0 items-center justify-between border-t border-panel-border bg-panel px-4 py-1 text-xs text-foreground/60">
      <div className="flex items-center gap-4">
        <span>{language}</span>
        {cursor && (
          <span>
            Ln {cursor.line}, Col {cursor.column}
          </span>
        )}
      </div>
      <div className="flex items-center gap-4">
        <span>UTF-8</span>
        <span className="capitalize">{theme}</span>
      </div>
    </footer>
  );
}
