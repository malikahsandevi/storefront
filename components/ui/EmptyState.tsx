import type { ReactNode } from "react";
import Card from "./Card";

/**
 * Phase B EmptyState: icon disc, one-line title, one-line
 * explanation, one action. Used wherever a list or section has
 * no real content to show — never fake zeros or blank space.
 */
export default function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <Card className="uiempty">
      <span className="uiempty__disc" aria-hidden>
        {icon}
      </span>
      <h3 className="uiempty__title">{title}</h3>
      {text && <p className="uiempty__text">{text}</p>}
      {action}
    </Card>
  );
}
