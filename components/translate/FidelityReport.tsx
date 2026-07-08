import type { TranslateResult } from "@/lib/types";

type Report = NonNullable<TranslateResult["fidelityReport"]>;

export default function FidelityReport({ report }: { report: Report }) {
  const scoreColor =
    report.score >= 90 ? "text-emerald-400" : report.score >= 70 ? "text-amber-400" : "text-red-400";

  return (
    <div className="rounded border border-panel-border bg-panel p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold">Translation Fidelity Report</h3>
        <span className={`text-lg font-bold ${scoreColor}`}>{report.score}%</span>
      </div>
      {report.notes.length === 0 ? (
        <p className="text-sm text-foreground/50">No semantic equivalence concerns flagged.</p>
      ) : (
        <ul className="space-y-1.5">
          {report.notes.map((note, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <SeverityBadge severity={note.severity} />
              <span className="text-foreground/80">{note.description}</span>
            </li>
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
