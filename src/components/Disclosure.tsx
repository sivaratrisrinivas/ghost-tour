/**
 * Tap-to-open section built on <details>, so it works without JavaScript and is accessible by default.
 * The summary row is at least 44px tall (R12.8). `box` is an inset grouped row; `plain` sits inside a card.
 */
export default function Disclosure({
  summary,
  children,
  variant = "box",
  summaryClassName = "text-ink",
  className = "",
}: {
  summary: React.ReactNode;
  children: React.ReactNode;
  variant?: "box" | "plain";
  summaryClassName?: string;
  className?: string;
}) {
  const shell = variant === "box" ? "rounded-field bg-surface-2/70 px-4 hover:bg-surface-2" : "border-t border-hairline";
  return (
    <details className={`group ${shell} ${className}`}>
      <summary
        className={`flex min-h-12 cursor-pointer list-none items-center gap-3 py-2 text-[17px] font-medium [&::-webkit-details-marker]:hidden hover:text-ink ${summaryClassName}`}
      >
        {summary}
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="ml-auto h-4 w-4 shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 5l7 7-7 7" />
        </svg>
      </summary>
      <div className="pb-3">{children}</div>
    </details>
  );
}
