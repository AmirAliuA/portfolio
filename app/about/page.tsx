import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import { FaGithub, FaLinkedin, FaTwitter } from "react-icons/fa";
import { SiHackthebox, SiTryhackme } from "react-icons/si";

import { MDXImageLightbox } from "@/components/mdx/MDXImageLightbox";

import SectionHeading from "@/components/sections/SectionHeading";
import { baseUrl } from "@/app/sitemap";
import {
  webdev,
  gamedev,
  tools,
  database,
  devops,
  operatingSystems,
} from "@/data/techstack";
import experience from "@/data/experience";
import { projects } from "@/data/projects";
import { certifications, countCertificationsByCategory } from "@/data/certifications";
import { getBlogListingPosts } from "@/lib/getBlogs";

const description =
  "Cybersecurity practitioner and vulnerability researcher based in Kosovo, focused on offensive security, reverse engineering, and web security.";

export const metadata: Metadata = {
  title: "About",
  description,
  openGraph: {
    title: "About | Amir Aliu",
    description,
    url: `${baseUrl}/about`,
    siteName: "Amir Aliu",
    images: [
      {
        url: `${baseUrl}/og?title=${encodeURIComponent("About | Amir Aliu")}&description=${encodeURIComponent(
          description
        )}`,
        width: 1200,
        height: 630,
        alt: "About Amir Aliu",
      },
    ],
    locale: "en_US",
    type: "profile",
  },
  twitter: {
    card: "summary_large_image",
    title: "About | Amir Aliu",
    description,
    images: [
      `${baseUrl}/og?title=${encodeURIComponent("About | Amir Aliu")}&description=${encodeURIComponent(
        description
      )}`,
    ],
  },
  alternates: {
    canonical: `${baseUrl}/about`,
  },
};

function getStartYear() {
  const startYears = experience
    .map((item) => Number.parseInt(item.start, 10))
    .filter((value) => Number.isFinite(value));

  return startYears.length ? Math.min(...startYears) : undefined;
}

const focusAreas = [
  {
    title: "Vulnerability research",
    description:
      "Analysing real systems, reproducing edge cases, and documenting impact with practical guidance on fixing it.",
    href: "/research",
  },
  {
    title: "CTFs and offensive practice",
    description:
      "Using CTF workflows to sharpen exploitation, forensics, and problem solving under pressure.",
    href: "/ctf-writeups",
  },
  {
    title: "Software development",
    description:
      "Building websites, web apps, browser extensions and other software, from the first idea to deployment.",
    href: "/projects",
  },
];

const interests = [
  "Offensive tools",
  "Browser extension security",
  "CTF infrastructure",
  "Responsible disclosure",
];

const toolGroups = [
  { title: "Operating systems", items: operatingSystems },
  { title: "Languages and frameworks", items: webdev },
  { title: "Tools", items: tools },
  { title: "Databases", items: database },
  { title: "DevOps", items: devops },
  { title: "Game development", items: gamedev },
];

const profiles = [
  { label: "GitHub", handle: "amiraliuks", href: "https://github.com/amiraliuks", Icon: FaGithub },
  { label: "LinkedIn", handle: "amiraliu", href: "https://www.linkedin.com/in/amiraliu/", Icon: FaLinkedin },
  { label: "Hack The Box", handle: "830466", href: "https://app.hackthebox.com/users/830466", Icon: SiHackthebox },
  { label: "TryHackMe", handle: "amiraliu", href: "https://tryhackme.com/p/amiraliu", Icon: SiTryhackme },
  { label: "X", handle: "amiraliuks", href: "https://x.com/amiraliuks", Icon: FaTwitter },
  { label: "Resume", handle: "PDF", href: "/amir-aliu-resume.pdf", Icon: FileText },
];

const photos = [
  {
    src: "/blog-posts/bsides-prishtina-2026/podium.jpg",
    width: 1080,
    height: 720,
    alt: "On stage with the KSAL Cyber Team after finishing 2nd at the BSides Prishtina 2026 CTF",
    caption: "2nd place with KSAL Cyber Team at BSides Prishtina 2026",
    href: "/blog/bsides-prishtina-2026",
  },
  {
    src: "/blog-posts/bsides-prishtina-2026/first-day.jpg",
    width: 855,
    height: 571,
    alt: "The main stage on the first day of BSides Prishtina 2026",
    caption: "First day of BSides Prishtina 2026",
    href: "/blog/bsides-prishtina-2026",
  },
  {
    src: "/certifications/badges/KOSOVA-AD.webp",
    width: 2400,
    height: 1642,
    alt: "Certificate from the Kosova and Luxembourg Capture the Flag Attack/Defense workshop",
    caption: "Attack/Defense CTF with Kosovo Cyber Team and Team Luxembourg",
    href: "/certifications",
  },
];

export default function AboutPage() {
  const posts = getBlogListingPosts();
  const certificationCounts = countCertificationsByCategory(certifications);
  const startYear = getStartYear();

  const stats = [
    { value: projects.length, label: "projects", href: "/projects" },
    { value: posts.length, label: "blog posts", href: "/blog" },
    { value: certificationCounts.ctf, label: "CTFs", href: "/certifications" },
    { value: certificationCounts.professional, label: "courses", href: "/certifications" },
  ];

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "About", item: `${baseUrl}/about` },
    ],
  };

  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Amir Aliu",
    url: baseUrl,
    jobTitle: "Cybersecurity Practitioner and Vulnerability Researcher",
    sameAs: profiles.filter((item) => item.href.startsWith("http")).map((item) => item.href),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
      />

      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">About</h1>
        <div className="mt-4 space-y-4 text-base leading-relaxed text-foreground/80">
          <p>
            I&apos;m Amir, a cybersecurity practitioner and vulnerability researcher from Kosovo.
            Most of my time goes into vulnerability research, bug bounty hunting and
            offensive security, with findings that include CVEs, CMS vulnerabilities and
            responsible disclosures across several platforms.
          </p>
          <p>
            I was a participant of Kosovo Cyber Team 2026, and I&apos;m a core member of the KSAL
            Cyber Team and KSAL Research Team, where I work on reverse engineering, web security
            and CTFs.
          </p>
        </div>

        <ul
          aria-label="Snapshot"
          className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground"
        >
          {stats.map((stat) => (
            <li key={stat.label} className="whitespace-nowrap">
              <Link href={stat.href} className="transition-colors hover:text-foreground">
                <span className="font-medium tabular-nums text-foreground">{stat.value}</span>{" "}
                {stat.label}
              </Link>
            </li>
          ))}
          {startYear && (
            <li className="whitespace-nowrap">
              Building since{" "}
              <span className="font-medium tabular-nums text-foreground">{startYear}</span>
            </li>
          )}
        </ul>
      </header>

      <section className="mt-12" aria-labelledby="about-photos">
        <SectionHeading id="about-photos">Photos</SectionHeading>
        <MDXImageLightbox>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 pt-2">
            {photos.map((photo, index) => (
              <figure key={photo.src} className={index === 0 ? "col-span-2" : undefined}>
                <div className="overflow-hidden rounded-md border border-border/60 bg-muted">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    sizes={index === 0 ? "(min-width: 768px) 672px, 100vw" : "(min-width: 768px) 336px, 50vw"}
                    priority={index === 0}
                    className="aspect-[3/2] h-auto w-full object-cover"
                  />
                </div>
                <figcaption className="mt-2 text-sm text-muted-foreground">
                  <Link
                    href={photo.href}
                    data-no-lightbox
                    className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
                  >
                    {photo.caption}
                  </Link>
                </figcaption>
              </figure>
            ))}
          </div>
        </MDXImageLightbox>
      </section>

      <section className="mt-12" aria-labelledby="about-focus">
        <SectionHeading id="about-focus">What I work on</SectionHeading>
        <ul>
          {focusAreas.map((area) => (
            <li key={area.title} className="border-b border-border/60 last:border-b-0">
              <Link href={area.href} className="group block py-3">
                <span className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-foreground underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
                    {area.title}
                  </span>
                  <ArrowUpRight
                    className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                    aria-hidden
                  />
                </span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                  {area.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-6 text-sm text-muted-foreground">Currently interested in</p>
        <ul aria-label="Current interests" className="mt-2 flex flex-wrap gap-2">
          {interests.map((interest) => (
            <li
              key={interest}
              className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground"
            >
              {interest}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="about-tools">
        <SectionHeading id="about-tools">Tools I use</SectionHeading>
        <div className="space-y-8 pt-2">
          {toolGroups.map((group) => (
            <div key={group.title}>
              <h3 className="text-sm text-muted-foreground">{group.title}</h3>
              <ul className="mt-1">
                {group.items.map((tool) => (
                  <li
                    key={tool.name}
                    className="grid gap-x-6 gap-y-0.5 border-b border-border/60 py-2.5 text-sm last:border-b-0 sm:grid-cols-[8rem_1fr]"
                  >
                    <span className="inline-flex items-center gap-2 font-medium text-foreground [&_svg]:!size-4 [&_svg]:!text-muted-foreground">
                      {tool.icon}
                      {tool.name}
                    </span>
                    <span className="text-muted-foreground">{tool.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12" aria-labelledby="about-profiles">
        <SectionHeading id="about-profiles">Elsewhere</SectionHeading>
        <ul className="grid sm:grid-cols-2 sm:gap-x-8">
          {profiles.map((profile) => {
            const external = profile.href.startsWith("http");
            return (
              <li key={profile.label} className="border-b border-border/60">
                <a
                  href={profile.href}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  className="group flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <span className="inline-flex items-center gap-2.5 text-foreground">
                    <profile.Icon
                      className="size-4 text-muted-foreground transition-colors group-hover:text-foreground"
                      aria-hidden
                    />
                    <span className="underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
                      {profile.label}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-muted-foreground transition-colors group-hover:text-foreground">
                    {profile.handle}
                    <ArrowUpRight className="size-3" aria-hidden />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
