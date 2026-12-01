/**
 * Broker comebacks (design.md §13, R11). Pure, no AI.
 * Each broker line points at the stop whose records answer it. The reply is a polite question built
 * from that stop's facts, checked with validateText; anything else falls back to NO_RECORD_REPLY.
 * Templates avoid number words (first, once, one…): the validator bans them.
 */
import { formatMonthYear, renderWinters } from "@/lib/tour/facts";
import { DATASETS, type Stop, type StopId } from "@/lib/tour/types";
import { validateStop, validateText } from "@/lib/tour/validate";

export const NO_RECORD_REPLY = "No record either way, so just ask for proof.";

export const BROKER_LINES = [
  { id: "fixed", line: "That was fixed" },
  { id: "old-buildings", line: "All old buildings have that" },
  { id: "never-heat", line: "We never had a heat problem" },
  { id: "just-dust", line: "It's just dust" },
  { id: "landlord-great", line: "The landlord is great" },
] as const;

export type ComebackId = (typeof BROKER_LINES)[number]["id"];

export interface Comeback {
  id: ComebackId;
  line: string;
  reply: string;
  /** The stop the reply is built from, or null for the fallback. */
  ruleId: StopId | null;
  stopArea: string | null;
  /** The record the reply leans on most (oldest open, else newest), so the user can show it. */
  proof: { label: string; url: string } | null;
}

const NOUN: Record<StopId, [string, string]> = {
  "leaks-mold": ["leak or mold record", "leak or mold records"],
  "heat-hot-water": ["heat or hot-water record", "heat or hot-water records"],
  pests: ["pest record", "pest records"],
  "class-c-open": ["immediately hazardous violation", "immediately hazardous violations"],
  "electrical-fire-gas": ["electrical, gas or fire-safety record", "electrical, gas or fire-safety records"],
  "this-flat": ["HPD violation for this unit", "HPD violations for this unit"],
};

function n(stop: Stop, k: number): string {
  const [one, many] = NOUN[stop.ruleId];
  return `${k} ${k === 1 ? one : many}`;
}

const latest = (s: Stop) => formatMonthYear(s.facts.lastDate);
const oldestOpen = (s: Stop) => formatMonthYear(s.facts.oldestOpenDate);

function mostOpen(stops: Stop[]): Stop | undefined {
  let best: Stop | undefined;
  for (const s of stops) if (s.facts.openCount > 0 && (!best || s.facts.openCount > best.facts.openCount)) best = s;
  return best;
}

const byId = (stops: Stop[], id: StopId) => stops.find((s) => s.ruleId === id);

type Plan = { stop: Stop; reply: string; useOpen: boolean } | null;

const PLANS: Record<ComebackId, (stops: Stop[]) => Plan> = {
  fixed(stops) {
    const open = mostOpen(stops);
    if (open) {
      return {
        stop: open,
        useOpen: true,
        reply: `Thanks. The city still lists ${n(open, open.facts.openCount)} as open, the oldest since ${oldestOpen(open)}. Could you show me the repair paperwork or the HPD dismissal for those?`,
      };
    }
    const top = stops[0];
    if (!top) return null;
    return {
      stop: top,
      useOpen: false,
      reply: `Good to hear. The city has ${n(top, top.facts.count)} here, the latest in ${latest(top)}. Could I see the repair paperwork for that work?`,
    };
  },
  "old-buildings"(stops) {
    // A claim about the building, so answer with the top building stop, not the unit stop.
    const top = stops.find((s) => s.ruleId !== "this-flat");
    if (!top) return null;
    return {
      stop: top,
      useOpen: false,
      reply: `That may be true. This building has ${n(top, top.facts.count)}, the latest in ${latest(top)}. What has the landlord done so it doesn't come back?`,
    };
  },
  "never-heat"(stops) {
    const heat = byId(stops, "heat-hot-water");
    if (!heat) return null;
    return {
      stop: heat,
      useOpen: false,
      reply: `Could you help me understand these? The city has ${n(heat, heat.facts.count)} here, ${renderWinters(heat.facts)}, the latest in ${latest(heat)}. What happened, and who do I call if the heat goes out?`,
    };
  },
  "just-dust"(stops) {
    const pests = byId(stops, "pests");
    if (pests) {
      return {
        stop: pests,
        useOpen: false,
        reply: `It might be. The city has ${n(pests, pests.facts.count)} here, the latest in ${latest(pests)}. When was the last extermination, and could I see the schedule?`,
      };
    }
    const leaks = byId(stops, "leaks-mold");
    if (!leaks) return null;
    return {
      stop: leaks,
      useOpen: false,
      reply: `It might be. The city has ${n(leaks, leaks.facts.count)} here, the latest in ${latest(leaks)}. Has that spot been checked for a leak?`,
    };
  },
  "landlord-great"(stops) {
    const c = byId(stops, "class-c-open");
    const target = c && c.facts.openCount > 0 ? c : mostOpen(stops);
    if (!target) return null;
    return {
      stop: target,
      useOpen: true,
      reply: `Glad to hear it. The city still lists ${n(target, target.facts.openCount)} as open, the oldest since ${oldestOpen(target)}. Is there a plan to clear them, and when?`,
    };
  },
};

function fallback(id: ComebackId, line: string): Comeback {
  return { id, line, reply: NO_RECORD_REPLY, ruleId: null, stopArea: null, proof: null };
}

/** `stops` must already be validated and in display order. Never throws. */
export function buildComebacks(stops: readonly Stop[]): Comeback[] {
  // Only stops that pass the full validator (facts recomputed from evidence) can back a reply.
  const list = (Array.isArray(stops) ? stops : []).filter((s) => {
    try {
      return validateStop(s).ok;
    } catch {
      return false;
    }
  });
  return BROKER_LINES.map(({ id, line }) => {
    let plan: Plan = null;
    try {
      plan = PLANS[id](list);
    } catch {
      plan = null;
    }
    if (!plan || plan.stop.evidence.length === 0) return fallback(id, line);
    if (!validateText(plan.reply, plan.stop).ok) return fallback(id, line); // R11.4
    const s = plan.stop;
    const rec = plan.useOpen ? s.evidence.find((r) => r.open && r.date === s.facts.oldestOpenDate) : s.evidence[0];
    const r = rec ?? s.evidence[0];
    return {
      id,
      line,
      reply: plan.reply,
      ruleId: s.ruleId,
      stopArea: s.area,
      proof: { label: `${DATASETS[r.dataset].short} #${r.id}`, url: r.sourceUrl },
    };
  });
}

/** The comebacks shown inside one stop's card (R17.2): those whose reply is built from that stop. */
export function comebacksFor(comebacks: readonly Comeback[], ruleId: StopId): Comeback[] {
  return comebacks.filter((c) => c.ruleId === ruleId);
}

/** Comebacks no stop on the tour backs (fallback replies, or a stop that was dropped): they go on the closing card. */
export function looseComebacks(comebacks: readonly Comeback[], stops: readonly Stop[]): Comeback[] {
  const ids = new Set(stops.map((s) => s.ruleId));
  return comebacks.filter((c) => c.ruleId === null || !ids.has(c.ruleId));
}
