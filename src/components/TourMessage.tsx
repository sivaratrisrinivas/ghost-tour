import DemoLinks from "@/components/DemoLinks";
import Icon from "@/components/Icon";
import TextLink from "@/components/TextLink";
import { readFixtureIndex } from "@/lib/data/source";

export function Shell({ children }: { children: React.ReactNode }) {
  return <main className="safe-page mx-auto w-full max-w-xl flex-1">{children}</main>;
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
          <TextLink href={retryHref} tap>
            Try again
          </TextLink>
        )}
        <TextLink href="/" tap>
          Search for another address
        </TextLink>
      </div>
      <DemoLinks demos={demos} heading="Demo buildings with saved records" />
    </Shell>
  );
}
