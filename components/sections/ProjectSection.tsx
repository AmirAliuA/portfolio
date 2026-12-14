"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import { projects, type Project } from "@/data/projects";
import { parseProjectDate } from "@/lib/utils";
import { tinyBlurDataURL } from "@/lib/image";
import { toSafeHref } from "@/lib/url-safety";

const baseUrl = "https://amiraliu.vercel.app";

// Tags that describe what kind of project it is, as opposed to its stack.
const categoryTags = new Set([
  "Web Development",
  "Software Development",
  "Game Development",
  "Browser Extension Development",
  "Mobile Development",
  "Machine Learning",
  "Cybersecurity",
  "Game Modding",
  "Hardware",
  "Security",
  "Automation",
  "Reverse Engineering",
]);

const filters = [
  { id: "web", label: "Web", tags: ["Web Development"] },
  { id: "security", label: "Security", tags: ["Cybersecurity", "Security", "Reverse Engineering"] },
  { id: "games", label: "Games", tags: ["Game Development", "Game Modding"] },
  {
    id: "tools",
    label: "Tools",
    tags: [
      "Software Development",
      "Mobile Development",
      "Browser Extension Development",
      "Automation",
      "Machine Learning",
    ],
  },
  { id: "hardware", label: "Hardware", tags: ["Hardware", "Embedded Systems", "Embedded Development"] },
];

function matchesFilter(project: Project, filterId: string) {
  if (filterId === "all") return true;
  const filter = filters.find((f) => f.id === filterId);
  return filter ? project.badge.some((tag) => filter.tags.includes(tag)) : false;
}

function stackOf(project: Project) {
  return project.badge.filter((tag) => !categoryTags.has(tag));
}

function yearOf(project: Project) {
  const year = parseProjectDate(project.createdAt).getFullYear();
  return Number.isNaN(year) ? "" : String(year);
}

function ProjectThumbnail({ project, priority }: { project: Project; priority: boolean }) {
  if (project.image) {
    return (
      <Image
        src={project.image}
        alt=""
        fill
        sizes="(min-width: 672px) 320px, 50vw"
        priority={priority}
        placeholder="blur"
        blurDataURL={tinyBlurDataURL}
        className={project.imageFit === "contain" ? "object-contain p-[14%]" : "object-cover"}
      />
    );
  }

  if (project.video) {
    // No autoplay: the first frame works as a still thumbnail.
    return (
      <video
        src={`${project.video}#t=0.5`}
        muted
        playsInline
        preload="metadata"
        aria-hidden
        className="pointer-events-none h-full w-full object-cover"
      />
    );
  }

  return null;
}

function ProjectTile({ project, priority }: { project: Project; priority: boolean }) {
  const primaryStack = stackOf(project)[0];
  const links = (project.links ?? [])
    .map((link) => ({ ...link, safeHref: toSafeHref(link.href, baseUrl) }))
    .filter((link) => link.safeHref);

  return (
    <li>
      <Link href={`/projects/${project.slug}`} className="group block">
        <span className="relative block aspect-video overflow-hidden rounded-md border border-border bg-muted transition-colors group-hover:border-foreground/30">
          <ProjectThumbnail project={project} priority={priority} />
        </span>
        <span className="mt-2.5 block text-sm font-medium leading-snug text-foreground transition-colors underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
          {project.title}
        </span>
        <span className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {project.description}
        </span>
        <span className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          <span className="tabular-nums">{yearOf(project)}</span>
          {primaryStack && <span>{primaryStack}</span>}
        </span>
      </Link>

      {links.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {links.map(({ type, safeHref, icon: Icon }) => (
            <li key={`${type}-${safeHref}`}>
              <a
                href={safeHref as string}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                <Icon className="size-3" aria-hidden />
                {type}
              </a>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default function ProjectsSection() {
  const [activeFilter, setActiveFilter] = useState("all");
  const sorted = useMemo(
    () =>
      [...projects].sort(
        (a, b) => parseProjectDate(b.createdAt).getTime() - parseProjectDate(a.createdAt).getTime()
      ),
    []
  );

  const filterOptions = [
    { id: "all", label: "All", count: sorted.length },
    ...filters.map((filter) => ({
      id: filter.id,
      label: filter.label,
      count: sorted.filter((project) => matchesFilter(project, filter.id)).length,
    })),
  ].filter((option) => option.count > 0);

  // Featured projects lead the unfiltered view; otherwise newest first.
  const visible = sorted
    .filter((project) => matchesFilter(project, activeFilter))
    .sort((a, b) =>
      activeFilter === "all" ? Number(Boolean(b.featured)) - Number(Boolean(a.featured)) : 0
    );

  return (
    <section>
      <div role="group" aria-label="Filter projects" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {filterOptions.map((option) => {
          const isActive = activeFilter === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setActiveFilter(option.id)}
              aria-pressed={isActive}
              className={`cursor-pointer transition-colors ${
                isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}{" "}
              <span className="tabular-nums text-muted-foreground/70">{option.count}</span>
            </button>
          );
        })}
      </div>

      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5">
        {visible.map((project, index) => (
          <ProjectTile key={project.id} project={project} priority={index < 4} />
        ))}
      </ul>
    </section>
  );
}
