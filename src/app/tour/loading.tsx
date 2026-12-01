import Card from "@/components/Card";
import Icon from "@/components/Icon";

function Bar({ w, h = "h-4" }: { w: string; h?: string }) {
  return <div className={`${h} ${w} rounded bg-slate-700/70`} />;
}

/** R5.10, R14.4: skeleton stop cards in the real cards' shape, so the tour lands without a jump. */
export default function Loading() {
  return (
    <main className="safe-page mx-auto w-full max-w-xl flex-1" aria-busy="true">
      <div className="flashlight relative flex items-center gap-3">
        <Icon name="lantern" className="lantern-sway h-8 w-8 text-amber-300" />
        <p role="status" className="text-lg text-slate-300">
          Pulling this building&apos;s city records…
        </p>
      </div>
      <ol aria-hidden="true" className="mt-6 flex flex-col gap-4">
        {["w-2/3", "w-1/2", "w-3/5"].map((w, i) => (
          <Card as="li" key={i} tone={i === 0 ? "high" : "medium"}>
            <Bar w="w-24" h="h-3" />
            <div className="mt-3">
              <Bar w={w} h="h-6" />
            </div>
            <div className="mt-3">
              <Bar w="w-5/6" />
            </div>
            <div className="mt-3 rounded-lg bg-slate-800/60 p-3">
              <Bar w="w-12" h="h-3" />
              <div className="mt-2 flex flex-col gap-2">
                <Bar w="w-full" />
                <Bar w="w-4/5" />
              </div>
            </div>
          </Card>
        ))}
      </ol>
    </main>
  );
}
