import { Desk } from "./desk";
import { ADJUSTER, TODAY, evaluateAll, groupResults, loadClaims } from "@/lib/evaluate";

export default function Home() {
  const tasks = evaluateAll();
  const groups = groupResults(tasks);
  const claims = loadClaims();
  const bulkReady = tasks.filter((task) => task.pile === "bulk-ready").length;
  const attention = tasks.length - bulkReady;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-[var(--muted)]">CoRelay</p>
          <h1 className="text-3xl font-semibold tracking-tight">{ADJUSTER}</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Auto claims desk · Today {TODAY} · California auto · Synthetic claims only
          </p>
        </div>
        <dl className="flex gap-6 text-sm">
          <Count label="Tasks" value={String(tasks.length)} />
          <Count label="Bulk-ready" value={String(bulkReady)} />
          <Count label="Needs attention" value={String(attention)} />
        </dl>
      </header>
      <p className="mb-5 text-sm text-[var(--muted)]">
        Drafts were checked against the rule cards. Nothing is sent until Maya approves it.
        Coverage, payment, denial, and the time-limited demand stay with her or with counsel.
      </p>
      <Desk tasks={tasks} groups={groups} claims={claims} />
    </main>
  );
}

function Count({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[var(--muted)]">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
