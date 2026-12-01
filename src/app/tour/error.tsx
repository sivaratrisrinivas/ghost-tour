"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { useEffect } from "react";

/** Unexpected failure while building a tour (design.md §9). Shows no record details. */
export default function TourError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-50">Something went wrong building this tour</h1>
      <p className="mt-3 text-lg text-slate-300">The city records may be slow right now. Try again in a minute.</p>
      <div className="mt-6 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-xl bg-amber-300 px-4 py-3 text-lg font-semibold text-slate-950 hover:bg-amber-200"
        >
          Try again
        </button>
        <Link href="/" className="text-lg text-amber-300 underline">
          Search for another address
        </Link>
      </div>
    </main>
  );
}
