import type { TranslateResult } from "@/lib/types";

type Explanation = NonNullable<TranslateResult["explanation"]>;

export default function ExplanationPanel({ explanation }: { explanation: Explanation }) {
  return (
    <div className="space-y-4 rounded border border-panel-border bg-panel p-3 text-sm">
      <div>
        <h3 className="mb-1 text-sm font-semibold">What changed</h3>
        <p className="text-foreground/80">{explanation.summary}</p>
      </div>
      {explanation.changes.length > 0 && (
        <ul className="space-y-2">
          {explanation.changes.map((c, i) => (
            <li key={i}>
              <p className="font-medium">{c.title}</p>
              <p className="text-foreground/70">{c.description}</p>
            </li>
          ))}
        </ul>
      )}
      {explanation.syntaxDifferences.length > 0 && (
        <Section title="Syntax differences" items={explanation.syntaxDifferences} />
      )}
      {explanation.limitations.length > 0 && <Section title="Limitations" items={explanation.limitations} />}
      {explanation.performanceNotes && (
        <div>
          <h3 className="mb-1 text-sm font-semibold">Performance implications</h3>
          <p className="text-foreground/80">{explanation.performanceNotes}</p>
        </div>
      )}
    </div>
  );
}

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-foreground/80">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
