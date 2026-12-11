import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Blocks from "@/components/detail/blocks";
import ScrambledText from "@/components/wierdtext";
import { details, getDetail } from "@/lib/details";
import type { ProjectDetail } from "@/lib/details/types";
import { site } from "@/lib/data";
import "../detail.css";

type Params = Promise<{ slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return details.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const detail = getDetail((await params).slug);
  return detail ? { title: `${detail.title} — ${site.name}`, description: detail.pitch } : {};
}

/**
 * A project's own page: what it is in one paragraph, then pictures. All of it
 * comes from the project's file in `lib/details`.
 */
export default async function ProjectPage({ params }: { params: Params }) {
  const detail = getDetail((await params).slug);
  if (!detail) notFound();
  const next = details[(details.indexOf(detail) + 1) % details.length];

  const title = (
    <h1 className="text-(--accent) font-black tracking-tighter leading-[0.9] text-[clamp(3.2rem,12vw,11rem)]">
      <ScrambledText radius={90} duration={0.6} speed={0.4} scrambleChars="*">
        {detail.title}
      </ScrambledText>
    </h1>
  );
  const pitch = (
    <p className="mt-8 font-bold tracking-tight leading-[1.08] text-[clamp(1.3rem,2.6vw,2.3rem)] max-w-[34ch]">{detail.pitch}</p>
  );

  return (
    <main className="px-4 sm:px-6 lg:px-8 pt-12" style={{ "--accent-base": detail.accent } as React.CSSProperties}>
      <section className={detail.compact ? "pt-10 sm:pt-16 pb-10 sm:pb-14" : "pt-10 sm:pt-16 pb-14 sm:pb-20"}>
        <div className="flex items-baseline justify-between gap-6 label soft">
          <Link href="/#projects">← Projects</Link>
          <span className="text-right">{detail.kicker}</span>
        </div>
        {detail.compact ? (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)] gap-x-12 gap-y-10 items-end">
            <div>
              {title}
              {pitch}
            </div>
            <Facts facts={detail.facts} className="grid grid-cols-2 lg:grid-cols-1 gap-x-6 gap-y-5" />
          </div>
        ) : (
          <>
            <div className="mt-6">{title}</div>
            {pitch}
            <Facts facts={detail.facts} className="mt-10 sm:mt-14 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-6" />
          </>
        )}
      </section>

      <Blocks blocks={detail.blocks} foldAll={detail.compact} />

      <footer className="rule pt-3 pb-16 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div className="md:col-span-2">
          <p className="font-bold tracking-tight leading-[1.08] text-[clamp(1.3rem,2.6vw,2.3rem)] max-w-[30ch]">{detail.ask}</p>
          <a href={`mailto:${site.email}`} className="mt-4 inline-block text-(--accent) font-bold text-[clamp(1.1rem,2.2vw,1.9rem)] tracking-tight underline underline-offset-8">
            <ScrambledText radius={40} duration={0.5} speed={0.5} scrambleChars="*">
              {site.email}
            </ScrambledText>
          </a>
        </div>
        <div className="label soft md:text-right space-y-2">
          <Link href="/#projects" className="block">
            ← All projects
          </Link>
          {next !== detail && (
            <Link href={`/projects/${next.slug}`} className="block">
              Next: {next.title} →
            </Link>
          )}
        </div>
      </footer>
    </main>
  );
}

/** The small labelled facts under (or beside) the pitch. */
function Facts({ facts, className }: { facts: ProjectDetail["facts"]; className: string }) {
  return (
    <dl className={className}>
      {facts.map((f) => (
        <div key={f.label} className="rule pt-2">
          <dt className="label soft">{f.label}</dt>
          <dd className="mt-1 text-[15px] leading-snug">
            {f.href ? (
              <a href={f.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                {f.value} ↗
              </a>
            ) : (
              f.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
