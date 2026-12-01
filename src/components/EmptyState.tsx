import { BASICS, BASICS_HEADING, BASICS_LABEL } from "@/lib/tour/basics";

/** R14.5: a ghost with its lantern up and nothing found. Decorative. */
function EmptyIllustration() {
  return (
    <svg viewBox="0 0 160 110" aria-hidden="true" focusable="false" className="h-28 w-auto">
      <defs>
        <radialGradient id="empty-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffb340" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#ffb340" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="112" cy="50" rx="44" ry="40" fill="url(#empty-glow)" />
      <ellipse cx="62" cy="102" rx="34" ry="4" fill="#2c2c2e" />
      <g className="ghost-float">
        <path
          d="M62 14c-17 0-30 13-30 30v48l8-6 8 6 7-6 7 6 7-6 8 6 7-6 8 6V44c0-17-13-30-30-30Z"
          fill="#1c1c1e"
          stroke="#d1d1d6"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="53" cy="42" r="3.5" fill="#d1d1d6" />
        <circle cx="71" cy="42" r="3.5" fill="#d1d1d6" />
        <path d="M55 56c4 3 10 3 14 0" fill="none" stroke="#d1d1d6" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M90 52c8-2 14-6 18-12" fill="none" stroke="#d1d1d6" strokeWidth="2.5" strokeLinecap="round" />
        <g stroke="#ffb340" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M108 30v6M103 30h10" />
          <path d="M102 38h12l2 4v14l-2 4h-12l-2-4V42l2-4Z" fill="#1c1c1e" />
          <path d="M108 45c2 2 2 5 0 7-2-2-2-5 0-7Z" fill="#ffb340" stroke="none" />
        </g>
      </g>
    </svg>
  );
}

/** R5.8, R4.6. Shown when no rule produced a stop. */
export default function EmptyState() {
  return (
    <section aria-labelledby="basics-heading" className="lantern-light mt-6 rounded-card lg:mt-0 bg-surface p-card ring-1 ring-white/[0.06]">
      <EmptyIllustration />
      <h2 id="basics-heading" className="title-lg mt-4">
        {BASICS_HEADING}
      </h2>
      <p className="mt-2 text-[15px] text-ink-2">{BASICS_LABEL}</p>
      <ul className="mt-6 flex flex-col gap-5">
        {BASICS.map((b) => (
          <li key={b.area}>
            <p className="eyebrow text-ink-3">{b.area}</p>
            <p className="mt-1.5 text-[17px] leading-snug text-ink">{b.check}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
