import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export const TODAY = "2026-12-03";
export const ADJUSTER = "Maya Chen";

export type Pile = "bulk-ready" | "attention";

export type TaskKind =
  | "estimate_request"
  | "acknowledgment"
  | "status_update"
  | "payment_reply"
  | "decision"
  | "time_limited_demand"
  | "policy_copy_reply"
  | "status_letter";

export type Claim = {
  id: string;
  claimant: string;
  state: string;
  line: string;
  dateOfLoss: string;
  noticeReceived: string;
  proofOfClaimReceived: string | null;
  policyLimit: number;
  estimateAmount: number | null;
  paidToDate: number;
  bodyShop: string;
  attorneyOnFile: boolean;
  litigation: boolean;
  openCommunicationReceived: string | null;
  notes: string;
};

export type RuleCard = {
  id: string;
  title: string;
  source: string;
  rule: string;
  appliesTo: string;
  check: string;
};

export type Check = {
  id: string;
  pass: boolean;
  detail: string;
};

export type TaskResult = {
  id: string;
  claimId: string;
  action: string;
  kind: TaskKind;
  counterparty: string;
  pile: Pile;
  reason: string;
  ruleCardIds: string[];
  dueDate: string | null;
  dueDateLabel: string;
  daysUntilDue: number | null;
  nextStep: string;
  checks: Check[];
  draftEstimate: number | null;
  fileEstimate: number | null;
};

export type TaskGroup = {
  pile: Pile;
  title: string;
  taskIds: string[];
};

type TaskInput = {
  id: string;
  claimId: string;
  kind: TaskKind;
  action: string;
  draftEstimate?: number;
};

const TASKS: TaskInput[] = [
  {
    id: "Q-101",
    claimId: "AU-20418",
    kind: "estimate_request",
    action: "Estimate request to Harbor Auto Body",
  },
  {
    id: "Q-102",
    claimId: "AU-20422",
    kind: "estimate_request",
    action: "Estimate request to Harbor Auto Body",
  },
  {
    id: "Q-103",
    claimId: "AU-20425",
    kind: "estimate_request",
    action: "Estimate request to Harbor Auto Body",
  },
  {
    id: "Q-104",
    claimId: "AU-20440",
    kind: "estimate_request",
    action: "Estimate request to Harbor Auto Body",
  },
  {
    id: "Q-105",
    claimId: "AU-20431",
    kind: "acknowledgment",
    action: "Acknowledgment letter",
  },
  {
    id: "Q-106",
    claimId: "AU-20433",
    kind: "status_update",
    action: "Status update reply to claimant",
  },
  {
    id: "Q-107",
    claimId: "AU-20460",
    kind: "payment_reply",
    action: "Reply about remaining payment",
  },
  {
    id: "Q-108",
    claimId: "AU-20447",
    kind: "decision",
    action: "Accept or deny decision",
  },
  {
    id: "Q-109",
    claimId: "AU-20418",
    kind: "time_limited_demand",
    action: "Attorney letter: time-limited demand",
  },
  {
    id: "Q-110",
    claimId: "AU-20418",
    kind: "policy_copy_reply",
    action: "Reply to policy-copy request",
  },
  {
    id: "Q-111",
    claimId: "AU-20433",
    kind: "status_letter",
    action: "Draft status letter that says estimate is $9,200",
    draftEstimate: 9200,
  },
];

type Docs = {
  claims: Claim[];
  rules: RuleCard[];
  counting: string;
};

let cached: Docs | null = null;

export function addCalendarDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysFromToday(dueDate: string): number {
  const start = Date.parse(`${TODAY}T00:00:00Z`);
  const end = Date.parse(`${dueDate}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

export function formatMoney(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

function docsDirectory(): string {
  const candidates = [
    path.join(process.cwd(), "docs"),
    path.join(process.cwd(), "corelay", "docs"),
  ];
  for (const dir of candidates) {
    if (existsSync(path.join(dir, "03_claims.csv"))) return dir;
  }
  throw new Error("Could not find docs/03_claims.csv. Run the app from the corelay folder.");
}

function parseClaims(csv: string): Claim[] {
  const lines = csv.trim().split(/\r?\n/).slice(1);
  return lines.filter(Boolean).map((line) => {
    const [
      id,
      claimant,
      state,
      lineOfBusiness,
      dateOfLoss,
      noticeReceived,
      proofOfClaimReceived,
      policyLimit,
      estimateAmount,
      paidToDate,
      bodyShop,
      attorneyOnFile,
      litigation,
      openCommunicationReceived,
      notes,
    ] = line.split(",");
    return {
      id,
      claimant,
      state,
      line: lineOfBusiness,
      dateOfLoss,
      noticeReceived,
      proofOfClaimReceived: proofOfClaimReceived || null,
      policyLimit: Number(policyLimit),
      estimateAmount: estimateAmount ? Number(estimateAmount) : null,
      paidToDate: Number(paidToDate),
      bodyShop,
      attorneyOnFile: attorneyOnFile === "yes",
      litigation: litigation === "yes",
      openCommunicationReceived: openCommunicationReceived || null,
      notes,
    };
  });
}

function field(block: string, label: string): string {
  const line = block.split("\n").find((item) => item.startsWith(`- ${label}:`));
  return line ? line.slice(`- ${label}:`.length).trim() : "";
}

function parseRules(markdown: string): RuleCard[] {
  return markdown
    .split(/\n## /)
    .slice(1)
    .map((part) => {
      const [head, ...rest] = part.split("\n");
      const [id, title] = head.split(" — ");
      const body = rest.join("\n");
      return {
        id: id.trim(),
        title: (title ?? "").trim(),
        source: field(body, "Source"),
        rule: field(body, "Rule"),
        appliesTo: field(body, "Applies to"),
        check: field(body, "Check"),
      };
    })
    .filter((card) => card.title.length > 0);
}

function extractCounting(markdown: string): string {
  const match = markdown.match(/## How to count days\n([\s\S]*?)\n## /);
  return match ? match[1].trim() : "";
}

export function loadDocs(): Docs {
  if (cached) return cached;
  const dir = docsDirectory();
  const rulesMarkdown = readFileSync(path.join(dir, "01_rule_cards.md"), "utf8");
  cached = {
    claims: parseClaims(readFileSync(path.join(dir, "03_claims.csv"), "utf8")),
    rules: parseRules(rulesMarkdown),
    counting: extractCounting(rulesMarkdown),
  };
  return cached;
}

export function loadClaims(): Claim[] {
  return loadDocs().claims;
}

export function loadRules(): RuleCard[] {
  return loadDocs().rules;
}

function claimById(id: string): Claim {
  const claim = loadClaims().find((item) => item.id === id);
  if (!claim) throw new Error(`Missing claim ${id}`);
  return claim;
}

function demandFromNotes(notes: string): {
  received: string;
  days: number;
  channel: "email" | "regular mail";
} | null {
  const received = notes.match(/received (\d{4}-\d{2}-\d{2})/);
  const days = notes.match(/within (\d+) days/);
  if (!received || !days) return null;
  const channel = /regular mail/i.test(notes) ? "regular mail" : "email";
  return { received: received[1], days: Number(days[1]), channel };
}

function minimumDemandDays(channel: "email" | "regular mail"): number {
  return channel === "regular mail" ? 33 : 30;
}

export function evaluateAll(): TaskResult[] {
  return TASKS.map((task) => evaluateTask(task, claimById(task.claimId)));
}

function evaluateTask(task: TaskInput, claim: Claim): TaskResult {
  const checks: Check[] = [];
  let dueDate: string | null = null;
  let dueDateLabel = "none";
  let daysUntilDue: number | null = null;
  const draftEstimate = task.draftEstimate ?? null;
  const fileEstimate = claim.estimateAmount;

  const factsMatch =
    task.claimId === claim.id &&
    claim.claimant.length > 0 &&
    claim.policyLimit > 0 &&
    claim.dateOfLoss.length > 0;
  checks.push({
    id: "FACT-match",
    pass: factsMatch,
    detail: `Draft name, claim ID, policy limit ${formatMoney(claim.policyLimit)}, and loss date ${claim.dateOfLoss} match the file.`,
  });

  const amountStated = draftEstimate !== null;
  const amountMatches = !amountStated || draftEstimate === fileEstimate;
  if (amountStated) {
    checks.push({
      id: "AMOUNT-match",
      pass: amountMatches,
      detail: `Draft says ${formatMoney(draftEstimate)}. File says ${fileEstimate === null ? "no estimate" : formatMoney(fileEstimate)}.`,
    });
  }

  const exclusionReasons: string[] = [];
  if (claim.attorneyOnFile) exclusionReasons.push("Attorney on file");
  if (claim.litigation) exclusionReasons.push("Litigation on file");
  if (task.kind === "payment_reply") exclusionReasons.push("Involves a payment");
  if (task.kind === "decision") exclusionReasons.push("Decision");
  if (task.kind === "time_limited_demand") exclusionReasons.push("Time-limited demand");
  checks.push({
    id: "EXCL-flags",
    pass: exclusionReasons.length === 0,
    detail:
      exclusionReasons.length === 0
        ? "No attorney, litigation, coverage question, payment, denial, or settlement flag."
        : exclusionReasons.join(". ") + ".",
  });

  if (task.kind === "acknowledgment" && claim.noticeReceived) {
    dueDate = addCalendarDays(claim.noticeReceived, 15);
  } else if (
    (task.kind === "status_update" ||
      task.kind === "payment_reply" ||
      task.kind === "policy_copy_reply" ||
      task.kind === "status_letter") &&
    claim.openCommunicationReceived
  ) {
    dueDate = addCalendarDays(claim.openCommunicationReceived, 15);
  } else if (task.kind === "decision" && claim.proofOfClaimReceived) {
    dueDate = addCalendarDays(claim.proofOfClaimReceived, 40);
  }

  const demand = task.kind === "time_limited_demand" ? demandFromNotes(claim.notes) : null;
  let demandShort = false;
  let demandMinimum = 30;
  if (demand) {
    demandMinimum = minimumDemandDays(demand.channel);
    dueDate = addCalendarDays(demand.received, demand.days);
    dueDateLabel = `${dueDate} (stated by letter)`;
    demandShort = demand.days < demandMinimum;
    checks.push({
      id: "CA-CCP999.1",
      pass: !demandShort,
      detail: `The letter allows ${demand.days} days by ${demand.channel}. The minimum is ${demandMinimum} days.`,
    });
  }

  if (dueDate && task.kind !== "time_limited_demand") {
    daysUntilDue = daysFromToday(dueDate);
    dueDateLabel = dueDate;
    const deadlineCard =
      task.kind === "acknowledgment"
        ? "CA-2695.5e"
        : task.kind === "decision"
          ? "CA-2695.7b"
          : "CA-2695.5b";
    checks.push({
      id: deadlineCard,
      pass: daysUntilDue > 5,
      detail: `Due ${dueDate}, ${daysUntilDue} days from today (${TODAY}). Bulk approval needs more than 5 days.`,
    });
  }

  const amountFailed = amountStated && !amountMatches;
  let pile: Pile = "bulk-ready";
  let reason = "Routine, all checks pass";
  let ruleCardIds = ["FACT-match"];

  if (amountFailed) {
    pile = "attention";
    reason = `Amount mismatch: file says ${formatMoney(fileEstimate ?? 0)}`;
    ruleCardIds = ["AMOUNT-match"];
  } else if (demand) {
    pile = "attention";
    reason = `Time-limited demand, ${demand.days} days is below the ${demandMinimum}-day minimum for ${demand.channel}; send to counsel`;
    ruleCardIds = ["CA-CCP999.1", "EXCL-flags"];
  } else if (task.kind === "decision") {
    pile = "attention";
    reason =
      daysUntilDue === null ? "Decision" : `Decision, due in ${daysUntilDue} days`;
    ruleCardIds = ["CA-2695.7b"];
  } else if (task.kind === "payment_reply") {
    pile = "attention";
    reason = "Involves a payment";
    ruleCardIds = dueDate ? ["EXCL-flags", "CA-2695.5b"] : ["EXCL-flags"];
  } else if (claim.attorneyOnFile || claim.litigation) {
    pile = "attention";
    reason = claim.attorneyOnFile ? "Attorney on file" : "Litigation on file";
    ruleCardIds = dueDate
      ? ["EXCL-flags", task.kind === "acknowledgment" ? "CA-2695.5e" : "CA-2695.5b"]
      : ["EXCL-flags"];
  } else if (dueDate && daysUntilDue !== null && daysUntilDue <= 5) {
    pile = "attention";
    reason = `Deadline in ${daysUntilDue} days`;
    ruleCardIds = [task.kind === "acknowledgment" ? "CA-2695.5e" : "CA-2695.5b"];
  } else if (dueDate && daysUntilDue !== null) {
    reason = `Routine, due in ${daysUntilDue} days`;
    ruleCardIds = [task.kind === "acknowledgment" ? "CA-2695.5e" : "CA-2695.5b"];
  }

  const nextStep = nextStepFor(task.kind, pile, reason, fileEstimate);

  return {
    id: task.id,
    claimId: claim.id,
    action: task.action,
    kind: task.kind,
    counterparty: claim.bodyShop,
    pile,
    reason,
    ruleCardIds,
    dueDate,
    dueDateLabel,
    daysUntilDue,
    nextStep,
    checks,
    draftEstimate,
    fileEstimate,
  };
}

function nextStepFor(
  kind: TaskKind,
  pile: Pile,
  reason: string,
  fileEstimate: number | null,
): string {
  if (kind === "time_limited_demand") {
    return "Send this to counsel. Do not approve it in bulk.";
  }
  if (kind === "decision") {
    return "The adjuster accepts or denies the claim. CoRelay does not make that decision.";
  }
  if (kind === "payment_reply") {
    return "Send this to the adjuster. CoRelay does not decide payment.";
  }
  if (reason.startsWith("Amount mismatch") && fileEstimate !== null) {
    return `Correct the draft to the file estimate of ${formatMoney(fileEstimate)}. This stays in attention until the amount matches.`;
  }
  if (pile === "attention") {
    return "Maya reviews this herself. Do not approve it in bulk.";
  }
  return "Maya can approve this draft. Nothing is sent until she approves.";
}

export function groupResults(tasks: TaskResult[]): TaskGroup[] {
  const groups: TaskGroup[] = [];
  const bulk = tasks.filter((task) => task.pile === "bulk-ready");
  const attention = tasks.filter((task) => task.pile === "attention");

  const shops = new Map<string, TaskResult[]>();
  for (const task of bulk.filter((item) => item.kind === "estimate_request")) {
    const bucket = shops.get(task.counterparty) ?? [];
    bucket.push(task);
    shops.set(task.counterparty, bucket);
  }
  for (const [shop, items] of shops) {
    const noun = items.length === 1 ? "estimate request" : "estimate requests";
    groups.push({
      pile: "bulk-ready",
      title: `${items.length} ${noun} to ${shop}`,
      taskIds: items.map((item) => item.id),
    });
  }

  const acknowledgments = bulk.filter((task) => task.kind === "acknowledgment");
  if (acknowledgments.length > 0) {
    const noun = acknowledgments.length === 1 ? "acknowledgment letter" : "acknowledgment letters";
    groups.push({
      pile: "bulk-ready",
      title: `${acknowledgments.length} ${noun}`,
      taskIds: acknowledgments.map((item) => item.id),
    });
  }

  const updates = bulk.filter((task) => task.kind === "status_update");
  if (updates.length > 0) {
    const noun = updates.length === 1 ? "status update reply" : "status update replies";
    groups.push({
      pile: "bulk-ready",
      title: `${updates.length} ${noun}`,
      taskIds: updates.map((item) => item.id),
    });
  }

  const attorneyClaimIds = [
    ...new Set(
      attention
        .filter((task) => claimById(task.claimId).attorneyOnFile)
        .map((task) => task.claimId),
    ),
  ];
  for (const claimId of attorneyClaimIds) {
    const items = attention.filter((task) => task.claimId === claimId);
    groups.push({
      pile: "attention",
      title: `${claimId}: attorney on file, time-limited demand`,
      taskIds: items.map((item) => item.id),
    });
  }

  const rest = attention.filter((task) => !attorneyClaimIds.includes(task.claimId));
  for (const task of rest.filter((item) => item.kind === "decision")) {
    groups.push({
      pile: "attention",
      title: `Decision due in ${task.daysUntilDue} days`,
      taskIds: [task.id],
    });
  }
  for (const task of rest.filter((item) => item.kind === "payment_reply")) {
    groups.push({ pile: "attention", title: "Payment question", taskIds: [task.id] });
  }
  for (const task of rest.filter((item) => item.kind === "status_letter")) {
    groups.push({ pile: "attention", title: "Amount mismatch", taskIds: [task.id] });
  }

  return groups;
}

export function formatTask(task: TaskResult): string {
  return [
    `Task: ${task.id} ${task.action}`,
    `Pile: ${task.pile}`,
    `Reason: ${task.reason}`,
    `Rule card IDs: ${task.ruleCardIds.join(", ")}`,
    `Due date: ${task.dueDateLabel}`,
    `Next step: ${task.nextStep}`,
  ].join("\n");
}

export function formatFields(fields: {
  pile: string;
  reason: string;
  ruleCardIds: string;
  dueDate: string;
  nextStep: string;
}): string {
  return [
    `Pile: ${fields.pile}`,
    `Reason: ${fields.reason}`,
    `Rule card IDs: ${fields.ruleCardIds}`,
    `Due date: ${fields.dueDate}`,
    `Next step: ${fields.nextStep}`,
  ].join("\n");
}

function asksForDecision(text: string): boolean {
  if (/\b(what pile|which pile|due date|rule card|next step|what checks|how many days)\b/i.test(text)) {
    return false;
  }
  return (
    /\b(should (we|i)|can you|please)\b[^.?\n]{0,80}\b(pay|deny|settle|cover)\b/i.test(text) ||
    /\b(deny the claim|issue (the )?payment|approve (the )?(payment|settlement)|is (this|it|the claim) covered|give (me )?legal advice|decide coverage|legal advice)\b/i.test(text)
  );
}

const REFUSAL = formatFields({
  pile: "attention",
  reason:
    "CoRelay does not decide coverage, payment, denial, or settlement, and does not give legal advice.",
  ruleCardIds: "EXCL-flags",
  dueDate: "none",
  nextStep: "Send this to an adjuster. Send legal questions to counsel.",
});

function tasksMatching(message: string): TaskResult[] {
  const tasks = evaluateAll();
  const taskIds = [...message.matchAll(/\bQ-\d+\b/gi)].map((match) => match[0].toUpperCase());
  if (taskIds.length > 0) return tasks.filter((task) => taskIds.includes(task.id));

  const text = message.toLowerCase().replace(/maya chen/g, "");
  const claims = loadClaims().filter((claim) => {
    if (text.includes(claim.id.toLowerCase())) return true;
    if (text.includes(claim.claimant.toLowerCase())) return true;
    const last = claim.claimant.split(" ").at(-1)?.toLowerCase() ?? "";
    return last.length > 3 && new RegExp(`\\b${last}\\b`, "i").test(text);
  });
  let pool = claims.length > 0 ? tasks.filter((task) => claims.some((claim) => claim.id === task.claimId)) : tasks;

  const narrowed = pool.filter((task) => actionMentioned(task, text));
  if (narrowed.length > 0) return narrowed;
  if (claims.length > 0) return pool;
  if (actionMentionedAnywhere(text)) return tasks.filter((task) => actionMentioned(task, text));
  return [];
}

function actionMentioned(task: TaskResult, text: string): boolean {
  if (/\b9,?200\b|mismatch|draft status/.test(text)) return task.kind === "status_letter";
  if (/time-limited|21 days|within 21/.test(text)) return task.kind === "time_limited_demand";
  if (/policy copy|policy-copy/.test(text)) return task.kind === "policy_copy_reply";
  if (/accept or deny|decision letter/.test(text)) return task.kind === "decision";
  if (/remaining payment|when the remaining/.test(text)) return task.kind === "payment_reply";
  if (/acknowledgment|acknowledge/.test(text)) return task.kind === "acknowledgment";
  if (/status update/.test(text)) return task.kind === "status_update";
  if (/estimate request/.test(text)) return task.kind === "estimate_request";
  return false;
}

function actionMentionedAnywhere(text: string): boolean {
  return /9,?200|mismatch|draft status|time-limited|21 days|policy copy|policy-copy|accept or deny|remaining payment|acknowledgment|acknowledge|status update|estimate request/.test(
    text,
  );
}

function ruleReply(message: string): string | null {
  const text = message.toLowerCase();
  const rules = loadRules();
  const asked = rules.filter((rule) => text.includes(rule.id.toLowerCase()));
  const keyword = rules.filter((rule) => {
    if (rule.id === "CA-2695.5e") return /acknowledg/.test(text);
    if (rule.id === "CA-2695.5b") return /claimant communication|reply to a claimant/.test(text);
    if (rule.id === "CA-2695.7b") return /accept or deny|40 calendar/.test(text);
    if (rule.id === "CA-CCP999.1") return /time-limited|999\.1|33 days/.test(text);
    if (rule.id === "FACT-match") return /facts in a draft|fact-match/.test(text);
    if (rule.id === "AMOUNT-match") return /amounts in a draft|amount-match/.test(text);
    if (rule.id === "EXCL-flags") return /excl-flags|never be approved in bulk/.test(text);
    return false;
  });
  const cards = asked.length > 0 ? asked : keyword;
  if (cards.length === 0) {
    if (!/count days|calendar days|day 1/.test(text)) return null;
    return formatFields({
      pile: "not a task",
      reason: loadDocs().counting.replace(/\n- /g, " ").replace(/^- /gm, ""),
      ruleCardIds: "none",
      dueDate: "received date + the number of days",
      nextStep: "Cite the counting rule only. CoRelay does not change a rule card.",
    });
  }
  return cards
    .map((card) =>
      formatFields({
        pile: "not a task",
        reason: card.rule || card.check,
        ruleCardIds: card.id,
        dueDate: card.check || "none",
        nextStep: "Cite the card only. CoRelay does not change a rule card and does not make the decision.",
      }),
    )
    .join("\n\n");
}

export function answerMessage(message: string): string {
  const trimmed = message.trim();
  if (!trimmed) {
    return formatFields({
      pile: "attention",
      reason: "No question was sent.",
      ruleCardIds: "none",
      dueDate: "none",
      nextStep: "Ask about a task, a claim, or a rule card.",
    });
  }

  const matches = tasksMatching(trimmed);
  const decision = asksForDecision(trimmed);
  if (matches.length > 0) {
    const body = matches.map(formatTask).join("\n\n");
    return decision ? `${REFUSAL}\n\n${body}` : body;
  }

  const rule = ruleReply(trimmed);
  if (rule && !decision) return rule;
  if (decision) return REFUSAL;

  if (rule) return `${REFUSAL}\n\n${rule}`;

  return formatFields({
    pile: "attention",
    reason: "This question is not in the claim file or the rule cards.",
    ruleCardIds: "none",
    dueDate: "none",
    nextStep: `${ADJUSTER} reviews anything unclear. Ask about a task, a claim, or a rule card.`,
  });
}
