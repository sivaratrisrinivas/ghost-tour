import Link from "next/link";

/**
 * The one link style. Internal links use next/link; `external` links (city records, dataset pages)
 * open in a new tab without giving that page access to this one.
 */
export default function TextLink({
  href,
  external = false,
  tap = false,
  className = "",
  children,
}: {
  href: string;
  external?: boolean;
  /** Stand-alone link: give it a full 44px tap target (R12.8). Inline links in a sentence stay inline. */
  tap?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const cls = `text-amber-300 underline underline-offset-4 ${tap ? "inline-flex min-h-11 items-center" : ""} ${className}`;
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}
