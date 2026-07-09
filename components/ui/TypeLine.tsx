interface TypeLineProps {
  index: number;
  as?: "div" | "li";
  className?: string;
  delayMs?: number;
  children: React.ReactNode;
}

// Reveals a "line" of content as if it were being typed out — used to stagger the Translate
// results (fidelity report, then explanation) into view line by line instead of all at once.
export default function TypeLine({ index, as = "div", className = "", delayMs = 90, children }: TypeLineProps) {
  const style = { animationDelay: `${index * delayMs}ms` };
  if (as === "li") {
    return (
      <li className={`animate-type-in ${className}`} style={style}>
        {children}
      </li>
    );
  }
  return (
    <div className={`animate-type-in ${className}`} style={style}>
      {children}
    </div>
  );
}
