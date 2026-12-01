import AddressSearch from "@/components/AddressSearch";
import Icon from "@/components/Icon";
import { readFixtureIndex } from "@/lib/data/source";

export default async function Home() {
  const demos = (await readFixtureIndex()).map(({ slug, label, bbl, bin }) => ({ slug, label, bbl, bin }));
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
      <header className="flashlight relative">
        <Icon name="ghost" className="ghost-float h-12 w-12 text-slate-200" />
        <h1 className="mt-3 text-3xl font-bold text-slate-50">Ghost Tour</h1>
        <p className="mt-2 mb-8 text-lg text-slate-300">
          Turn a NYC building&apos;s public records into a 10-minute viewing script: where to look,
          what to ask, and the city record behind each line.
        </p>
      </header>
      <AddressSearch demos={demos} />
    </main>
  );
}
