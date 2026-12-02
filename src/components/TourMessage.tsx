import DemoLinks from "@/components/DemoLinks";
import Icon from "@/components/Icon";
import TextLink from "@/components/TextLink";
import { readFixtureIndex } from "@/lib/data/source";

/** Page frame. `wide` is the two-column tour (R18.1); everything else stays one readable column. */
export function Shell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return <main className={`safe-page mx-auto w-full flex-1 ${wide ? "max-w-xl lg:max-w-6xl lg:pt-12" : "max-w-xl"}`}>{children}</main>;
}

/** Full-page message for the error table in design.md §9, with demo links as a way out (R1.5). */
export default async function TourMessage({ title, body, retryHref }: { title: string; body: string; retryHref?: string }) {
  const demos = await readFixtureIndex();
  return (
    <Shell>
      <Icon name="ghost" className="ghost-float h-10 w-10 text-ink-3" />
      <h1 className="title-lg mt-6">{title}</h1>
      <p className="mt-3 text-[19px] leading-snug text-ink-2">{body}</p>
      <div className="mt-6 flex flex-col gap-1 text-[17px]">
        {retryHref && (
          <TextLink href={retryHref} tap tone="nav">
            Try again
          </TextLink>
        )}
        <TextLink href="/" tap tone="nav">
          Search for another address
        </TextLink>
      </div>
      <DemoLinks demos={demos} heading="Demo buildings with saved records" />
    </Shell>
  );
}
