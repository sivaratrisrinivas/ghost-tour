import Link from "next/link";

/**
 * The one link style. Internal links use next/link; `external` links (city records, dataset pages)
 * open in a new tab without giving that page access to this one.
 *
 * Two tones (design.md §22): `proof` (teal, the default) means "this leads to a city record" — the
 * product's whole promise, made visible. `nav` is neutral ink and is for going somewhere else
 * (back to the search, retry). Neither is amber: the accent belongs to the one primary button per
 * screen, so a link can never out-shout it.
 */
export default function TextLink({
  href,
  external = false,
  tap = false,
  tone = "proof",
  className = "",
  children,
}: {
  href: string;
  external?: boolean;
  /** Stand-alone link: give it a full 44px tap target (R12.8). Inline links in a sentence stay inline. */
  tap?: boolean;
  tone?: "proof" | "nav";
  className?: string;
  children: React.ReactNode;
}) {
  const cls =
    tone === "proof"
      ? `text-proof underline decoration-proof/40 underline-offset-4 hover:text-proof-hover hover:decoration-proof ${tap ? "inline-flex min-h-11 items-center" : ""}`
      : `text-ink-2 underline decoration-ink-2/40 underline-offset-4 hover:text-ink hover:decoration-ink ${tap ? "inline-flex min-h-11 items-center" : ""}`;
  const full = `${cls} ${className}`;
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={full}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={full}>
      {children}
    </Link>
  );
}