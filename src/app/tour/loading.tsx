import Icon from "@/components/Icon";

/** R5.10: shown while the tour page loads city records. */
export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10" aria-busy="true">
      <div className="flashlight relative flex items-center gap-3">
        <Icon name="lantern" className="ghost-float h-8 w-8 text-amber-300" />
        <p role="status" className="text-lg text-slate-300">
          Pulling this building&apos;s city records…
        </p>
      </div>
    </main>
  );
}
