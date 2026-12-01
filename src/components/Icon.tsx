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
  drop: <path d="M12 3c3.5 4.5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 2.5-6.5 6-11Z" />,
  flame: <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.4 1.2-4 2.5-5 .2 1.6 1 2.6 2 3 .3-3-.5-5.5.5-8Z" />,
  bug: (
    <>
      <rect x="8" y="8" width="8" height="11" rx="4" />
      <path d="M12 8v11M9 5l1.5 3M15 5l-1.5 3M4 12h4M16 12h4M5 18l3-2M19 18l-3-2" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3 2.5 20h19L12 3Z" />
      <path d="M12 10v4M12 17v.5" />
    </>
  ),
  bolt: <path d="M13 2 5 14h6l-1 8 8-12h-6l1-8Z" />,
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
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
