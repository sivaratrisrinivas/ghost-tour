import Link from "next/link";
import DemoLinks from "@/components/DemoLinks";
import Icon from "@/components/Icon";
import { readFixtureIndex } from "@/lib/data/source";

export function Shell({ children }: { children: React.ReactNode }) {
  return <main className="safe-page mx-auto w-full max-w-xl flex-1">{children}</main>;
}

/** Full-page message for the error table in design.md §9, with demo links as a way out (R1.5). */
export default async function TourMessage({ title, body, retryHref }: { title: string; body: string; retryHref?: string }) {
  const demos = await readFixtureIndex();
  return (
    <Shell>
      <Icon name="ghost" className="h-10 w-10 text-slate-400" />
      <h1 className="mt-3 text-2xl font-bold text-slate-50">{title}</h1>
      <p className="mt-3 text-lg text-slate-300">{body}</p>
      <div className="mt-6 flex flex-col gap-3 text-lg">
        {retryHref && (
          <Link href={retryHref} className="text-amber-300 underline underline-offset-4">
            Try again
          </Link>
        )}
        <Link href="/" className="text-amber-300 underline underline-offset-4">
          Search for another address
        </Link>
      </div>
      <DemoLinks demos={demos} heading="Demo buildings with saved records" />
    </Shell>
  );
}
