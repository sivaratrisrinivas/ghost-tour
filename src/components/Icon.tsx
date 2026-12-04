/** Small inline SVG icons (no icon library). Decorative: hidden from screen readers. */
const PATHS: Record<string, React.ReactNode> = {
  ghost: (
    <>
      <path d="M12 2a7 7 0 0 0-7 7v12l2.3-1.7L9.7 21 12 19.3l2.3 1.7 2.4-1.7L19 21V9a7 7 0 0 0-7-7Z" />
      <circle cx="9.5" cy="10" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="10" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  lantern: (
    <>
      <path d="M9 3h6M12 3v2" />
      <path d="M8 7h8l1 2v9l-1 2H8l-1-2V9l1-2Z" />
      <path d="M12 11c1.2 1.3 1.2 3 0 4-1.2-1-1.2-2.7 0-4Z" fill="currentColor" stroke="none" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3 2.5 20h19L12 3Z" />
      <path d="M12 10v4M12 17v.5" />
    </>
  ),
  // Room icons (R13.3), one per stop area.
  bathroom: (
    <>
      <path d="M3 12h18v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-3Z" />
      <path d="M6 12V6.5a2.5 2.5 0 0 1 4.6-1.4" />
      <path d="M9.5 7.5 12 5M7 19l-1 2M17 19l1 2" />
    </>
  ),
  radiator: (
    <>
      <rect x="4" y="6" width="16" height="12" rx="2" />
      <path d="M8 6v12M12 6v12M16 6v12M6 18v2.5M18 18v2.5M2 9h2" />
    </>
  ),
  kitchen: (
    <>
      <path d="M3 13h18l-1.4 5.6A2 2 0 0 1 17.7 20H6.3a2 2 0 0 1-1.9-1.4L3 13Z" />
      <path d="M11 13V6.5a2.5 2.5 0 0 1 5 0V8" />
      <path d="M8 10.5h6" />
    </>
  ),
  outlet: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="3" />
      <path d="M10 8v3M14 8v3" />
      <path d="M10.5 17v-1.5a1.5 1.5 0 0 1 3 0V17Z" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
  "arrow-right": <path d="M5 12h14M13 6l6 6-6 6" />,
  "chevron-left": <path d="M15 5l-7 7 7 7" />,
  "chevron-right": <path d="M9 5l7 7-7 7" />,
  "chevron-down": <path d="M6 9l6 6 6-6" />,
  "location": (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  speaker: (
    <>
      <path d="M4 10v4h4l5 4V6L8 10H4Z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </>
  ),
  stop: <rect x="7" y="7" width="10" height="10" rx="2" />,
  quote: <path d="M7 7h4v4c0 3-1.5 5-4 6M14 7h4v4c0 3-1.5 5-4 6" />,
};

export default function Icon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {PATHS[name] ?? PATHS.ghost}
    </svg>
  );
}
