/*
 * The building blocks every mail app panel is made of, so each one reads the
 * same way: a header with the app's state, its switch and what you can do,
 * a row of facts, then how it works next to its options, then good to know.
 */

import type { ReactNode } from "react";
import { Info, type LucideIcon } from "lucide-react";
import { cx } from "../lib/utils";

export function AppHeader({
  icon: Icon,
  mark,
  title,
  state,
  toggle,
  actions,
}: {
  icon: LucideIcon;
  /** Colour of the app's tile: is-outlook, is-thunderbird, is-carddav, or none. */
  mark?: string;
  title: string;
  state: ReactNode;
  toggle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="ad-head">
      <div className="ad-head-row">
        <span className={cx("app-mark ad-mark", mark)} aria-hidden="true">
          <Icon size={22} />
        </span>
        <div className="ad-title">
          <h2>{title}</h2>
          {state}
        </div>
        {toggle}
      </div>
      {actions && <div className="ad-actions">{actions}</div>}
    </header>
  );
}

/** A row of short facts: where things are, when they last happened. */
export function Stats({ children }: { children: ReactNode }) {
  return <dl className="ad-stats">{children}</dl>;
}

export function Stat({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cx("ad-stat", wide && "is-wide")}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function Section({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cx("ad-section", className)}>
      <h3 className="eyebrow">{title}</h3>
      {children}
    </section>
  );
}

/** Notes worth knowing, each on its own line. */
export function Notes({ items }: { items: ReactNode[] }) {
  const shown = items.filter(Boolean);
  if (!shown.length) return null;
  return (
    <ul className="ad-notes">
      {shown.map((n, i) => (
        <li key={i}>
          <Info size={14} aria-hidden="true" />
          <span>{n}</span>
        </li>
      ))}
    </ul>
  );
}
