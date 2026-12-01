import Icon from "@/components/Icon";

function Bar({ w, h = "h-4" }: { w: string; h?: string }) {
  return <div className={`${h} ${w} rounded-full bg-surface-2`} />;
}

/** R5.10, R14.4: one skeleton card in the real card's shape, so the deck lands without a jump. The lantern is the one moving thing. */
export default function Loading() {
  return (
    <main className="safe-page mx-auto w-full max-w-xl flex-1" aria-busy="true">
      <div className="flex min-h-11 items-center gap-3">
        <Icon name="lantern" className="lantern-sway h-6 w-6 text-accent" />
        <p role="status" className="text-[17px] text-ink-2">
          Reading this building&apos;s city records…
        </p>
      </div>
      <div className="mt-4">
        <Bar w="w-3/4" h="h-8" />
      </div>
      <div aria-hidden="true" className="mt-8 rounded-card bg-surface p-card ring-1 ring-white/[0.06]">
        <Bar w="w-28" h="h-3" />
        <div className="mt-4">
          <Bar w="w-2/3" h="h-7" />
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <Bar w="w-full" h="h-3" />
          <Bar w="w-5/6" h="h-3" />
        </div>
        <div className="mt-8 flex flex-col gap-2">
          <Bar w="w-12" h="h-3" />
          <Bar w="w-full" h="h-5" />
          <Bar w="w-4/5" h="h-5" />
        </div>
        <div className="mt-6 flex flex-col gap-2">
          <Bar w="w-12" h="h-3" />
          <Bar w="w-full" h="h-5" />
          <Bar w="w-3/5" h="h-5" />
        </div>
      </div>
    </main>
  );
}
