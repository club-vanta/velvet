import { Link } from "react-router-dom";

/** A line for a screen that does not exist or the viewer may not open, with a link back. */
export function OrgItemNotFound({
  text,
  backTo,
  backLabel,
}: {
  text: string;
  backTo: string;
  backLabel: string;
}) {
  return (
    <div className="space-y-2 text-sm" data-cy="org-item-not-found">
      <p className="text-muted-foreground">{text}</p>
      <Link to={backTo} className="underline underline-offset-4">
        {backLabel}
      </Link>
    </div>
  );
}
