import Link from "next/link";
import { IconArrow } from "../icons";

/**
 * Phase B section heading, from the approved Marketplace
 * mockup: a Poppins title on the left, an optional short lead
 * under it, and a teal "See all" link on the right.
 */
export default function SectionHeading({
  title,
  lead,
  href,
  hrefLabel = "See all",
  id,
}: {
  title: string;
  lead?: string;
  href?: string;
  hrefLabel?: string;
  id?: string;
}) {
  return (
    <div className="mk-shead" data-reveal>
      <div className="mk-shead__main">
        <h2 id={id} className="mk-shead__title">
          {title}
        </h2>
        {lead && <p className="mk-shead__lead">{lead}</p>}
      </div>
      {href && (
        <Link href={href} className="mk-shead__link">
          {hrefLabel} <IconArrow className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
