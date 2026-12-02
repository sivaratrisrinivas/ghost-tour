"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { useEffect } from "react";

/** Unexpected failure while building a tour (design.md §9). Shows no record details. */
export default function TourError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="safe-page mx-auto w-full max-w-xl flex-1">
      <h1 className="title-lg mt-10">Something went wrong building this tour</h1>
      <p className="mt-3 text-[19px] leading-snug text-ink-2">The city records may be slow right now. Try again in a minute.</p>
      <div className="mt-8 flex flex-col items-start gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="press min-h-12 rounded-full bg-accent px-6 text-[17px] font-semibold text-black hover:bg-accent-hover"
        >
          Try again
        </button>
        <Link href="/" className="inline-flex min-h-11 items-center text-[17px] text-ink-2 hover:text-ink">
          Search for another address
        </Link>
      </div>
    </main>
  );
}
