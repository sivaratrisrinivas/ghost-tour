/**
 * Tap-to-open section built on <details>, so it works without JavaScript and is accessible by default.
 * The summary row is at least 44px tall (R12.8). `box` draws a card; `plain` sits inside one.
 */
export default function Disclosure({
  summary,
  children,
  variant = "box",
  summaryClassName = "text-slate-100",
  className = "",
}: {
  summary: React.ReactNode;
  children: React.ReactNode;
  variant?: "box" | "plain";
  summaryClassName?: string;
  className?: string;
}) {
  const shell = variant === "box" ? "rounded-card border border-slate-700 bg-slate-900/80 px-3 py-1" : "border-t border-slate-700/70";
  return (
    <details className={`group ${shell} ${className}`}>
      <summary
        className={`flex min-h-11 cursor-pointer list-none items-center gap-2 py-1 text-base font-medium [&::-webkit-details-marker]:hidden ${summaryClassName}`}
      >
        {summary}
        <span aria-hidden="true" className="ml-auto text-amber-300 transition-transform group-open:rotate-90 motion-reduce:transition-none">
          ›
        </span>
      </summary>
      <div className="pb-2">{children}</div>
    </details>
  );
}
