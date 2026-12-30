import type { ReactNode } from "react";
import "./card.css";

const paths = {
  info: "M12 3a9 9 0 1 0 .01 0M12 11v5m0-9v.25",
  done: "M12 3a9 9 0 1 0 .01 0M8 12l3 3 5-6",
  alert: "M10 4Q12 1 14 4L22 18Q23 21 20 21H4Q1 21 2 18ZM12 9v4m0 4v.1",
  book: "M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20",
  target: "M19 11a8 8 0 1 1-6-6M15 13a4 4 0 1 1-5-5M11 13L21 3M17 3v4h4",
  review: "M4 10a8 8 0 1 1 1 7M4 5v5h5m3-2v5l3 2",
  note: "M4 4h16v16H4ZM8 9h8m-8 5h5",
  bell: "M5 17h14l-2-4V9a5 5 0 0 0-10 0v4ZM10 20q2 2 4 0",
  arrow: "M5 12h14m-6-6 6 6-6 6",
};
export type Tone = "plain" | "brand" | "info" | "success" | "caution" | "error";
type SymbolName = keyof typeof paths;
export function Mark({ icon }: { icon: SymbolName }) {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[icon]} />
    </svg>
  );
}
type CardProps = {
  title: ReactNode;
  children?: ReactNode;
  tone?: Tone;
  icon?: SymbolName;
  meta?: ReactNode;
  footer?: ReactNode;
  compact?: boolean;
  live?: boolean;
};
export function Card({
  title,
  children,
  tone = "plain",
  icon,
  meta,
  footer,
  compact = false,
  live = false,
}: CardProps) {
  return (
    <div
      className={"shore-card" + (compact ? " compact" : "")}
      data-tone={tone}
      role={live ? "status" : undefined}
    >
      {icon && (
        <div className="shore-icon">
          <Mark icon={icon} />
        </div>
      )}
      <div className="shore-copy">
        <div className="shore-top">
          <div className="shore-title">{title}</div>
          {meta && <div className="shore-meta">{meta}</div>}
        </div>
        {children != null && <div className="shore-content">{children}</div>}
        {footer && <div className="shore-footer">{footer}</div>}
      </div>
    </div>
  );
}
const statusIcons = {
  plain: "note",
  info: "info",
  brand: "bell",
  success: "done",
  caution: "alert",
  error: "alert",
} as const;
export function Message({
  tone = "info",
  ...props
}: Omit<CardProps, "compact">) {
  return <Card compact live icon={statusIcons[tone]} tone={tone} {...props} />;
}
export function ActionCard({
  title,
  subtitle,
  action,
  icon = "arrow",
  selected,
}: {
  title: string;
  subtitle: string;
  action: () => void;
  icon?: SymbolName;
  selected?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className="shore-card compact action"
      data-tone={selected ? "brand" : "plain"}
      onClick={action}
    >
      <div className="shore-icon">
        <Mark icon={icon} />
      </div>
      <div className="shore-copy">
        <div className="shore-title">{title}</div>
        <div className="shore-content">{subtitle}</div>
      </div>
      <div className="endmark">
        <Mark icon={selected ? "done" : "arrow"} />
      </div>
    </button>
  );
}
export function FactsCard({
  title,
  fields,
  source,
}: {
  title: string;
  fields: Record<string, string | undefined>;
  source?: string;
}) {
  const supplied = Object.entries(fields).filter(([, v]) => v?.trim());
  const missing = Object.entries(fields)
    .filter(([, v]) => !v?.trim())
    .map(([k]) => k);
  return (
    <Card
      title={title}
      footer={
        source && /^https:\/\//.test(source) ? (
          <a target="_blank" rel="noreferrer" href={source}>
            核对原文 ↗
          </a>
        ) : null
      }
    >
      {supplied.length > 0 && (
        <dl className="facts">
          {supplied.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {!!missing.length && (
        <small>{missing.join("、")}未提供，请核对原表。</small>
      )}
    </Card>
  );
}
