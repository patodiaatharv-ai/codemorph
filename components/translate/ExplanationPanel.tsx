import TypeLine from "@/components/ui/TypeLine";
import type { TranslateResult } from "@/lib/types";

type Explanation = NonNullable<TranslateResult["explanation"]>;

export default function ExplanationPanel({
  explanation,
  startIndex = 0,
}: {
  explanation: Explanation;
  startIndex?: number;
}) {
  let i = startIndex;
  const summaryIndex = i++;
  const changeIndices = explanation.changes.map(() => i++);
  const syntaxStartIndex = i;
  if (explanation.syntaxDifferences.length > 0) i += 1 + explanation.syntaxDifferences.length;
  const limitationsStartIndex = i;
  if (explanation.limitations.length > 0) i += 1 + explanation.limitations.length;
  const performanceIndex = explanation.performanceNotes ? i++ : -1;

  return (
    <div className="space-y-4 rounded border border-panel-border bg-panel p-3 text-sm">
      <TypeLine index={summaryIndex}>
        <h3 className="mb-1 text-sm font-semibold">What changed</h3>
        <p className="text-foreground/80">{explanation.summary}</p>
      </TypeLine>
      {explanation.changes.length > 0 && (
        <ul className="space-y-2">
          {explanation.changes.map((c, idx) => (
            <TypeLine as="li" key={idx} index={changeIndices[idx]}>
              <p className="font-medium">{c.title}</p>
              <p className="text-foreground/70">{c.description}</p>
            </TypeLine>
          ))}
        </ul>
      )}
      {explanation.syntaxDifferences.length > 0 && (
        <Section title="Syntax differences" items={explanation.syntaxDifferences} startIndex={syntaxStartIndex} />
      )}
      {explanation.limitations.length > 0 && (
        <Section title="Limitations" items={explanation.limitations} startIndex={limitationsStartIndex} />
      )}
      {explanation.performanceNotes && (
        <TypeLine index={performanceIndex}>
          <h3 className="mb-1 text-sm font-semibold">Performance implications</h3>
          <p className="text-foreground/80">{explanation.performanceNotes}</p>
        </TypeLine>
      )}
    </div>
  );
}

function Section({ title, items, startIndex }: { title: string; items: string[]; startIndex: number }) {
  return (
    <div>
      <TypeLine index={startIndex}>
        <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      </TypeLine>
      <ul className="list-disc space-y-1 pl-5 text-foreground/80">
        {items.map((item, i) => (
          <TypeLine as="li" key={i} index={startIndex + 1 + i}>
            {item}
          </TypeLine>
        ))}
      </ul>
    </div>
  );
}
