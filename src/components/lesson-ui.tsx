"use client";

import type { ReactNode } from "react";

export function LessonTile({
  title,
  hint,
  done = false,
  doneLabel,
  onClick,
}: {
  title: ReactNode;
  hint: ReactNode;
  done?: boolean;
  doneLabel: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="tile">
      <div className="row-top">
        <div className="heading">{title}</div>
        {done && (
          <span className="done-mark" title={doneLabel}>
            ✓
          </span>
        )}
      </div>
      <div className="hint">{hint}</div>
    </button>
  );
}

export function LessonRules({ items }: { items: ReactNode[] }) {
  return (
    <ul className="card card-lg rules muted">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}
