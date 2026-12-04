"use client";

import { useState } from "react";
import type { Claim, TaskGroup, TaskResult } from "@/lib/evaluate";

export function Desk({
  tasks,
  groups,
  claims,
}: {
  tasks: TaskResult[];
  groups: TaskGroup[];
  claims: Claim[];
}) {
  const [selectedId, setSelectedId] = useState("Q-111");
  const [marks, setMarks] = useState<Record<string, "approved" | "returned">>({});
  const selected = tasks.find((task) => task.id === selectedId) ?? tasks[0];
  const claim = claims.find((item) => item.id === selected.claimId);
  const mark = marks[selected.id];
  const bulk = groups.filter((group) => group.pile === "bulk-ready");
  const attention = groups.filter((group) => group.pile === "attention");

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <div className="space-y-6">
        <PileList
          title="Bulk-ready"
          groups={bulk}
          tasks={tasks}
          selectedId={selected.id}
          onSelect={setSelectedId}
        />
        <PileList
          title="Needs attention"
          groups={attention}
          tasks={tasks}
          selectedId={selected.id}
          onSelect={setSelectedId}
        />
      </div>

      <article className="min-w-0 rounded-lg border border-[var(--line)] bg-[var(--card)] p-5">
        <p className="text-sm text-[var(--muted)]">
          {selected.id} · {selected.claimId}
          {claim ? ` · ${claim.claimant}` : ""}
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight break-words">{selected.action}</h2>
        <p className="mt-3">
          <Status pile={selected.pile} />
          <span className="ml-3 text-sm">{selected.reason}</span>
        </p>

        {selected.draftEstimate !== null && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Fact label="Draft estimate" value={money(selected.draftEstimate)} warn />
            <Fact
              label="File estimate"
              value={selected.fileEstimate === null ? "None" : money(selected.fileEstimate)}
            />
          </div>
        )}

        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <Fact label="Due date" value={selected.dueDateLabel} />
          <Fact label="Rule cards" value={selected.ruleCardIds.join(", ")} />
          <Fact label="Next step" value={selected.nextStep} wide />
        </dl>

        {claim && (
          <div className="mt-5 border-t border-[var(--line)] pt-4 text-sm">
            <h3 className="font-medium">Claim file</h3>
            <p className="mt-2 text-[var(--muted)]">
              {claim.line} · loss {claim.dateOfLoss} · limit {money(claim.policyLimit)} · paid{" "}
              {money(claim.paidToDate)} · {claim.bodyShop}
              {claim.attorneyOnFile ? " · attorney on file" : ""}
              {claim.litigation ? " · litigation" : ""}
            </p>
            {claim.notes ? <p className="mt-2 break-words">{claim.notes}</p> : null}
          </div>
        )}

        <ul className="mt-5 space-y-2">
          {selected.checks.map((check) => (
            <li key={check.id} className="break-words rounded-md border border-[var(--line)] px-3 py-2 text-sm">
              <span className="font-medium">{check.pass ? "Pass" : "Fail"}</span>
              <span className="mx-2 text-[var(--muted)]">{check.id}</span>
              {check.detail}
            </li>
          ))}
        </ul>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={selected.pile === "attention"}
            onClick={() => setMarks((current) => ({ ...current, [selected.id]: "approved" }))}
            className="rounded-md bg-[var(--ready)] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-[#b7c7bc]"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => setMarks((current) => ({ ...current, [selected.id]: "returned" }))}
            className="rounded-md border border-[var(--line)] px-4 py-2 text-sm font-medium"
          >
            Send back
          </button>
        </div>
        <p className="mt-3 text-sm text-[var(--muted)]">
          {mark === "approved" && "Marked approved on this screen. Nothing was sent."}
          {mark === "returned" && "Marked sent back on this screen. Nothing was sent."}
          {!mark && "Nothing is sent from this screen. Approval stays with Maya Chen."}
        </p>
      </article>
    </div>
  );
}

function PileList({
  title,
  groups,
  tasks,
  selectedId,
  onSelect,
}: {
  title: string;
  groups: TaskGroup[];
  tasks: TaskResult[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">{title}</h2>
      <div className="mt-3 space-y-4">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="text-sm font-medium">{group.title}</p>
            <ul className="mt-2 space-y-1">
              {group.taskIds.map((id) => {
                const task = tasks.find((item) => item.id === id);
                if (!task) return null;
                const selected = task.id === selectedId;
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(task.id)}
                      className={`w-full rounded-md border px-3 py-2 text-left text-sm ${
                        selected
                          ? "border-[var(--ink)] bg-[var(--card)]"
                          : "border-transparent bg-transparent hover:bg-[var(--card)]"
                      }`}
                    >
                      <span className="font-medium">{task.id}</span>
                      <span className="mt-0.5 block text-[var(--muted)]">{task.action}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function Status({ pile }: { pile: TaskResult["pile"] }) {
  const attention = pile === "attention";
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
        attention ? "bg-[#f3d9d4] text-[#6f2e26]" : "bg-[#d7eee1] text-[#145233]"
      }`}
    >
      {attention ? "Needs attention" : "Bulk-ready"}
    </span>
  );
}

function Fact({
  label,
  value,
  warn = false,
  wide = false,
}: {
  label: string;
  value: string;
  warn?: boolean;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-[var(--muted)]">{label}</dt>
      <dd className={`font-medium ${warn ? "text-[#8f3d32]" : ""}`}>{value}</dd>
    </div>
  );
}

function money(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}
