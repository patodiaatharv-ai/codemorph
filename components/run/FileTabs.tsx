"use client";

export interface RunFileTab {
  id: string;
  name: string;
}

interface FileTabsProps {
  files: RunFileTab[];
  activeFileId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
}

// VS-Code-style file tabs for the Compile & Run editor. The first file in the list is always the
// entry point (what actually gets compiled/run) — the rest are sibling files sent alongside it
// (see RunFile in lib/types.ts) so #include/import can see them.
export default function FileTabs({ files, activeFileId, onSelect, onAdd, onRename, onDelete }: FileTabsProps) {
  return (
    <div className="flex items-center gap-0.5 overflow-x-auto border-b border-panel-border bg-panel px-2">
      {files.map((f, i) => (
        <div
          key={f.id}
          className={`group flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-1.5 text-xs ${
            f.id === activeFileId
              ? "border-accent text-foreground"
              : "border-transparent text-foreground/50 hover:text-foreground/80"
          }`}
          title={i === 0 ? `${f.name} (entry point)` : f.name}
        >
          <button onClick={() => onSelect(f.id)} onDoubleClick={() => onRename(f.id)} className="cursor-pointer">
            {f.name}
          </button>
          <button
            onClick={() => onRename(f.id)}
            className="hidden text-foreground/40 hover:text-accent group-hover:inline"
            aria-label={`Rename ${f.name}`}
            title="Rename"
          >
            ✎
          </button>
          {files.length > 1 && (
            <button
              onClick={() => onDelete(f.id)}
              className="hidden text-foreground/40 hover:text-red-400 group-hover:inline"
              aria-label={`Close ${f.name}`}
            >
              ×
            </button>
          )}
        </div>
      ))}
      <button
        onClick={onAdd}
        className="shrink-0 px-2 py-1.5 text-sm text-foreground/50 hover:text-foreground"
        aria-label="Add file"
        title="Add file"
      >
        +
      </button>
    </div>
  );
}
