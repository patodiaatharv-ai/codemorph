import TypeLine from "@/components/ui/TypeLine";
import type { TranslateResult } from "@/lib/types";

type Report = NonNullable<TranslateResult["fidelityReport"]>;

// How many "lines" this component will render for a given report — used by TranslatePanel to
// offset ExplanationPanel's stagger so it starts typing in only after this column finishes.
export function fidelityLineCount(report: Report): number {
  return 1 + Math.max(report.notes.length, 1);
}

export default function FidelityReport({ report, startIndex = 0 }: { report: Report; startIndex?: number }) {
  const scoreColor =
    report.score >= 90 ? "text-emerald-400" : report.score >= 70 ? "text-amber-400" : "text-red-400";

  return (
    <div className="rounded border border-panel-border bg-panel p-3">
      <TypeLine index={startIndex} className="mb-2 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold">Translation Fidelity Report</h3>
        <span className={`text-lg font-bold ${scoreColor}`}>{report.score}%</span>
      </TypeLine>
      {report.notes.length === 0 ? (
        <TypeLine index={startIndex + 1} className="text-sm text-foreground/50">
          No semantic equivalence concerns flagged.
        </TypeLine>
      ) : (
        <ul className="space-y-1.5">
          {report.notes.map((note, i) => (
            <TypeLine as="li" key={i} index={startIndex + 1 + i} className="flex items-start gap-2 text-sm">
              <SeverityBadge severity={note.severity} />
              <span className="text-foreground/80">{note.description}</span>
            </TypeLine>
          ))}
        </ul>
      )}
    </div>
  );
}

function SeverityBadge({ severity }: { severity: "info" | "warning" | "critical" }) {
  const styles: Record<typeof severity, string> = {
    info: "bg-blue-500/20 text-blue-300",
    warning: "bg-amber-500/20 text-amber-300",
    critical: "bg-red-500/20 text-red-300",
  };
  return (
    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${styles[severity]}`}>
      {severity}
    </span>
  );
}
