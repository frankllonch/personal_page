import type { ReactNode } from "react";
import ScrambledText from "@/components/wierdtext";

/**
 * A numbered section: hairline, number, title, an optional note on the right.
 * `collapsible` folds the body behind the header (shut by default, a native <details>).
 */
export default function Section({
  id,
  index,
  title,
  aside,
  collapsible,
  open,
  children,
}: {
  id: string;
  index: string;
  title: string;
  aside?: string;
  collapsible?: boolean;
  /** With `collapsible`: start unfolded. */
  open?: boolean;
  children: ReactNode;
}) {
  const heading = (
    <h2 className="flex items-baseline gap-4 font-bold text-2xl sm:text-3xl tracking-tight">
      <span className="label soft font-normal">{index}</span>
      <ScrambledText radius={30} duration={0.5} speed={0.5} scrambleChars="*">
        {title}
      </ScrambledText>
    </h2>
  );

  if (collapsible) {
    return (
      <section id={id} className="rule pt-3 pb-5 has-[details[open]]:pb-14 sm:has-[details[open]]:pb-20 scroll-mt-12">
        <details className="section-fold" open={open}>
          <summary className="flex items-baseline justify-between gap-6 cursor-pointer list-none">
            {heading}
            <span className="flex items-baseline gap-4 label soft text-right">
              {aside && <span className="hidden sm:inline">{aside}</span>}
              <span className="section-fold-sign text-(--accent)" aria-hidden="true" />
            </span>
          </summary>
          <div className="mt-6 sm:mt-8">{children}</div>
        </details>
      </section>
    );
  }

  return (
    <section id={id} className="rule pt-3 pb-14 sm:pb-20 scroll-mt-12">
      <div className="flex items-baseline justify-between gap-6 mb-6 sm:mb-8">
        {heading}
        {aside && <div className="label soft text-right">{aside}</div>}
      </div>
      {children}
    </section>
  );
}
