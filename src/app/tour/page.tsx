import Link from "next/link";
import { isValidBbl, isValidBin } from "@/lib/data/geosearch";

function one(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

export default async function TourPage(props: PageProps<"/tour">) {
  const sp = await props.searchParams;
  const bbl = one(sp.bbl);
  const bin = one(sp.bin);
  const label = one(sp.label).slice(0, 120);

  if (!isValidBbl(bbl) || !isValidBin(bin)) {
    return (
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
        <h1 className="text-2xl font-bold text-slate-50">That building link looks broken</h1>
        <p className="mt-3 text-lg text-slate-300">
          <Link href="/" className="text-amber-300 underline">
            Search for the address again
          </Link>
          .
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-50">{label || "Selected building"}</h1>
      <p className="mt-1 text-sm text-slate-400">
        BBL {bbl} · BIN {bin}
      </p>
      <p className="mt-6 text-lg text-slate-300">Tour coming soon.</p>
    </main>
  );
}
