import type { ReactNode } from "react";
import BackButton from "@/components/BackButton";

/**
 * The shared frame for the store's policy / information pages
 * (Privacy, Terms, Returns & Refunds, About): the marketplace
 * page head (eyebrow, display title, lead) over one card panel
 * of headed sections. Content is passed in as plain sections so
 * each page file stays a readable document. (Phase B skin —
 * structure and copy unchanged.)
 */
export interface PolicySection {
  heading: string;
  body: ReactNode[];
}

export default function PolicyLayout({
  label,
  title,
  intro,
  sections,
}: {
  label: string;
  title: ReactNode;
  intro: string;
  sections: PolicySection[];
}) {
  return (
    <div className="wrap mk-scope pb-14 md:pb-20">
      <div className="pt-6">
        <BackButton />
      </div>
      <div className="mk-phead">
        <p className="mk-phead__eyebrow">{label}</p>
        <h1 className="mk-phead__title">{title}</h1>
        <p className="mk-phead__lead">{intro}</p>
      </div>
      <div className="panel panel--pad mt-8 w-full">
        {sections.map((section, i) => (
          <section key={section.heading} className={i > 0 ? "mt-8" : undefined}>
            <h2 className="font-display text-lg font-semibold text-cream">{section.heading}</h2>
            {section.body.map((paragraph, j) => (
              <div key={j} className="mt-2.5 text-sm leading-relaxed text-muted">
                {paragraph}
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
