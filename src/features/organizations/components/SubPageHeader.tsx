import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

/** The heading of an org sub-screen: a way back to a fixed parent, the title, and an optional action. */
export function SubPageHeader({
  title,
  backTo,
  backLabel,
  action,
}: {
  title: string;
  backTo: string;
  backLabel: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <Link
        to={backTo}
        aria-label={backLabel}
        data-cy="sub-page-back"
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      </Link>
      <h1
        data-cy="sub-page-title"
        className="flex-1 min-w-0 text-2xl font-semibold break-words"
      >
        {title}
      </h1>
      {action}
    </div>
  );
}
