import Link from "next/link";
import ScrambledText from "@/components/wierdtext";
import { getDetail } from "@/lib/details";
import type { Project } from "@/lib/projects";

const STATUS: Record<NonNullable<Project["status"]>, string> = {
  new: "New",
  upcoming: "Upcoming",
};

const KIND: Record<Project["kind"], string> = {
  personal: "Personal",
  client: "Client",
  uni: "Uni work",
  tfg: "TFG",
};

/**
 * One project in the hairline grid. With a detail page it opens that page,
 * carries a square in the project's colour and inverts to that colour;
 * without one it opens the project's link and inverts to white.
 */
export default function ProjectBox({ project }: { project: Project }) {
  const detail = getDetail(project.slug);
  const Box = detail ? Link : "a";
  const to = detail ? { href: `/projects/${project.slug}` } : { href: project.link, target: "_blank", rel: "noopener noreferrer" };
  return (
    <Box {...to} className="box" style={detail && ({ "--box-accent": detail.accent } as React.CSSProperties)}>
      <span className={`box-kind box-kind-${project.kind} label`}>{KIND[project.kind]}</span>
      <div className="flex items-baseline justify-end label soft">
        <span>{project.status ? STATUS[project.status] : project.year}</span>
      </div>
      <h3 className="mt-6 mb-3 font-bold text-2xl sm:text-[1.7rem] leading-[1.05] tracking-tight">
        <ScrambledText radius={40} duration={0.5} speed={0.5} scrambleChars="*">
          {project.title}
        </ScrambledText>
      </h3>
      <p className="text-[15px] leading-snug max-w-[34ch]">{project.description}</p>
      <div className="mt-auto pt-6 flex items-end justify-between gap-4 label soft">
        <span>{project.tags.join("  ·  ")}</span>
        <span aria-hidden="true" className="flex items-center gap-2">
          {detail && <span className="box-mark" />}
          <span className="box-arrow">{detail ? "→" : "↗"}</span>
        </span>
      </div>
    </Box>
  );
}
