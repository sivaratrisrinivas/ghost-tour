import type { Severity } from "@/lib/tour/types";

export type CardTone = Severity | "neutral";

/**
 * R13.2, R17.6: one raised surface. High cards carry a warm-red lantern light and a red hairline;
 * medium and low stay plain. Severity is always named in text, so colour is never the only cue.
 */
const TONE: Record<CardTone, string> = {
  high: "ring-1 ring-sev-high/30",
  medium: "ring-1 ring-white/[0.06]",
  low: "ring-1 ring-white/[0.06]",
  neutral: "ring-1 ring-white/[0.06]",
};

type CardProps = { tone?: CardTone; as?: "div" | "li" | "section"; className?: string; children: React.ReactNode } & Omit<
  React.HTMLAttributes<HTMLElement>,
  "className" | "children"
>;

export default function Card({ tone = "neutral", as: Tag = "div", className = "", children, ...rest }: CardProps) {
  return (
    <Tag {...rest} className={`rounded-card bg-surface p-card ${TONE[tone]} ${className}`}>
      {children}
    </Tag>
  );
}
