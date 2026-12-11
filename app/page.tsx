import Section from "@/components/section";
import ProjectBox from "@/components/project-box";
import EntryBox from "@/components/entry-box";
import UselessStuff from "@/components/useless/useless-stuff";
import ScrambledText from "@/components/wierdtext";
import Face from "@/components/face";
import { projects } from "@/lib/projects";
import { site, works, education } from "@/lib/data";

/**
 * One page, top to bottom: my head (it follows the cursor), the projects, where I have worked,
 * where I have studied, how to reach me. Everything on it is text in a
 * hairline grid; the only motion is the scramble on hover.
 */
export default function Home() {
  const year = new Date().getFullYear();

  return (
    <main className="px-4 sm:px-6 lg:px-8 pt-12">
      {/* FACE AND FACTS */}
      <section className="pt-2 sm:pt-4 pb-10 sm:pb-14">
        {/* Wide screens: head, statement, facts in three columns, the facts taking whatever width is left so no gap opens. Narrower: head and statement, facts underneath. */}
        <div className="grid items-center xl:items-start gap-x-10 xl:gap-x-12 gap-y-6 md:grid-cols-[auto_1fr] xl:grid-cols-[auto_auto_minmax(17rem,1fr)]">
          <Face />
          <h1 className="font-bold tracking-tight leading-[1.06] text-[clamp(1.4rem,2.7vw,3.1rem)] xl:text-[clamp(1.4rem,2.5vw,3.1rem)] max-w-[24ch] xl:pl-2 xl:pt-3">
            <ScrambledText radius={60} duration={0.6} speed={0.4} scrambleChars="*">
              {site.statement}
            </ScrambledText>
          </h1>
          <div className="md:col-span-2 xl:col-span-1">
            <dl className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-2 gap-x-6 gap-y-5">
              {site.facts.map((f) => (
                <div key={f.label} className="rule pt-2">
                  <dt className="label soft">{f.label}</dt>
                  <dd className="mt-1 text-[15px] xl:text-[14px] leading-snug">{f.value}</dd>
                </div>
              ))}
            </dl>
            <dl className="mt-5 grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-1 gap-x-6 gap-y-5">
              <div className="rule pt-2 col-span-2 lg:col-span-3 xl:col-span-1">
                <dt className="label soft">Skills</dt>
                <dd className="mt-1 grid sm:grid-cols-2 xl:grid-cols-1 gap-x-6 gap-y-2 text-[15px] xl:text-[14px] leading-snug">
                  {site.skills.map((g) => (
                    <p key={g.label}>
                      <span className="soft">{g.label}: </span>
                      {g.items.join(" · ")}
                    </p>
                  ))}
                </dd>
              </div>
              <div className="rule pt-2 col-span-2 lg:col-span-1">
                <dt className="label soft">Languages</dt>
                <dd className="mt-1 text-[15px] xl:text-[14px] leading-snug">{site.languages.join(" · ")}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* PROJECTS */}
      <Section id="projects" index="01" title="Projects">
        <div className="boxes grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {projects.map((p) => (
            <ProjectBox key={p.slug} project={p} />
          ))}
        </div>
      </Section>

      {/* EXPERIENCE */}
      <Section id="experience" index="02" title="Experience">
        <div className="boxes grid-cols-1 sm:grid-cols-3">
          {works.map((w) => (
            <EntryBox key={w.name} entry={w} />
          ))}
        </div>
      </Section>

      {/* EDUCATION */}
      <Section id="education" index="03" title="Education">
        <div className="boxes grid-cols-1 sm:grid-cols-3">
          {education.map((e) => (
            <EntryBox key={e.name} entry={e} />
          ))}
        </div>
      </Section>

      {/* USELESS STUFF — the title is spelled like this on purpose */}
      <Section id="useless" index="04" title="useless stuff u didnt know u needed">
        <UselessStuff />
      </Section>

      {/* CONTACT / COLOPHON */}
      <footer id="contact" className="rule pt-3 pb-16 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div>
          <div className="label soft">Contact</div>
          <a href={`mailto:${site.email}`} className="mt-2 block font-bold text-[clamp(1.1rem,2.2vw,1.9rem)] tracking-tight">
            <ScrambledText radius={40} duration={0.5} speed={0.5} scrambleChars="*">
              {site.email}
            </ScrambledText>
          </a>
        </div>
        <div>
          <div className="label soft">Elsewhere</div>
          <ul className="mt-2 space-y-1 text-[15px]">
            {site.links.map((l) => (
              <li key={l.href}>
                <a href={l.href} target={l.href.startsWith("/") || l.href.startsWith("mailto") ? undefined : "_blank"} rel="noopener noreferrer">
                  <ScrambledText radius={20} duration={0.4} speed={0.5} scrambleChars="*">
                    {l.label}
                  </ScrambledText>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="text-[15px] leading-snug soft md:text-right">
          <p>
            © {year} {site.name}.{" "}
            <a href="https://github.com/frankllonch/personal_page" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Source</a>
            {" · "}
            <a href="https://gabrielferrate.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">After gabrielferrate.com</a>
          </p>
        </div>
      </footer>
    </main>
  );
}
