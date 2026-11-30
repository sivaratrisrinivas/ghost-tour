/** R5.10: shown while the tour page loads city records. */
export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10" aria-busy="true">
      <p role="status" className="text-lg text-slate-300">
        Pulling this building&apos;s city records…
      </p>
    </main>
  );
}
