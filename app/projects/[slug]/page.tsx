import { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

import { MDXImageLightbox } from "@/components/mdx/MDXImageLightbox";
import SectionHeading from "@/components/sections/SectionHeading";
import { projects } from "@/data/projects";
import { createDateFormatter } from "@/lib/dates";
import { tinyBlurDataURL } from "@/lib/image";
import { parseProjectDate } from "@/lib/utils";
import { toSafeHref, toSafeHttpUrl } from "@/lib/url-safety";
import { baseUrl } from "@/app/sitemap";
import { notFoundMetadata } from "@/lib/notFoundMetadata";

const MAX_FEATURES = 8;

const dateFormatter = createDateFormatter({
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatDate(value: string) {
  const date = parseProjectDate(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

function isVideoSrc(src: string) {
  return /\.(mp4|webm|mov)$/i.test(src.split("?")[0] ?? "");
}
const IMAGE_FILE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif", ".svg"];

function splitFeature(feature: string) {
  const [label, ...rest] = feature.split(" - ");
  const detail = rest.join(" - ").trim();

  if (!detail) return { label: null, detail: feature.trim() };
  return { label: label.trim(), detail };
}

function shortenFeature(feature: string, maxLength = 170) {
  if (feature.length <= maxLength) return feature;
  return `${feature.slice(0, maxLength - 3).trimEnd()}...`;
}

function toAbsoluteProjectImageUrl(image?: string) {
  if (!image) return undefined;
  if (image.startsWith("http://") || image.startsWith("https://")) {
    return toSafeHttpUrl(image);
  }

  const absolute = image.startsWith("/") ? `${baseUrl}${image}` : `${baseUrl}/${image}`;
  return toSafeHttpUrl(absolute);
}

function isLikelyImagePath(value?: string) {
  if (!value) return false;
  const withoutQuery = value.split("?")[0]?.toLowerCase() ?? "";
  return IMAGE_FILE_EXTENSIONS.some((extension) => withoutQuery.endsWith(extension));
}

function getProjectOgImage(project: (typeof projects)[number]) {
  if (isLikelyImagePath(project.image)) {
    return toAbsoluteProjectImageUrl(project.image);
  }

  const galleryImage = project.postImages?.find((item) => isLikelyImagePath(item.src))?.src;
  return toAbsoluteProjectImageUrl(galleryImage);
}

export async function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) return notFoundMetadata;

  const absoluteImage = getProjectOgImage(project);
  const topStack = project.badge?.slice(0, 3).join(", ");
  const safeDescription = topStack
    ? `${project.description} Built with ${topStack}.`
    : project.description;
  const socialDescription =
    safeDescription.length > 180 ? `${safeDescription.slice(0, 177).trimEnd()}...` : safeDescription;
  const pageUrl = `${baseUrl}/projects/${project.slug}`;
  const ogTitle = `${project.title} | Project | Amir Aliu`;

  const ogImage =
    absoluteImage ??
    `${baseUrl}/og?title=${encodeURIComponent(ogTitle)}&description=${encodeURIComponent(
      socialDescription
    )}`;

  return {
    title: project.title,
    description: safeDescription,
    keywords: project.badge,
    openGraph: {
      title: ogTitle,
      description: socialDescription,
      url: pageUrl,
      type: "article",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${project.title} project preview`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: socialDescription,
      images: [ogImage],
    },
    alternates: {
      canonical: pageUrl,
    },
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);

  if (!project) return notFound();

  const validLinks = (project.links || [])
    .map((link) => ({
      ...link,
      safeHref: toSafeHref(link.href, baseUrl),
    }))
    .filter((link) => Boolean(link.safeHref));
  const featureItems = (project.features || []).filter(Boolean);
  const visibleFeatures = featureItems.slice(0, MAX_FEATURES);
  const galleryItems = project.postImages ?? [];

  const hasBadges = Array.isArray(project.badge) && project.badge.length > 0;
  const hasGallery = galleryItems.length > 0;
  const hasFeatures = visibleFeatures.length > 0;
  const hasLinks = validLinks.length > 0;
  const pageUrl = `${baseUrl}/projects/${project.slug}`;
  const absoluteImage = getProjectOgImage(project);

  const projectSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: project.title,
    description: project.description,
    codeRepository: project.links?.find((link) => /source|github/i.test(link.type))?.href,
    dateCreated: project.createdAt,
    url: pageUrl,
    image: absoluteImage,
    author: {
      "@type": "Person",
      name: "Amir Aliu",
      url: baseUrl,
    },
  };

  const moreProjects = projects
    .filter((item) => item.slug !== project.slug)
    .sort(
      (a, b) => parseProjectDate(b.createdAt).getTime() - parseProjectDate(a.createdAt).getTime()
    )
    .slice(0, 3);

  return (
    <article className="pb-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(projectSchema),
        }}
      />

      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/projects" className="transition-colors hover:text-foreground">
          Projects
        </Link>
      </nav>

      <header className="mt-5">
        <h1 className="text-3xl font-semibold leading-tight tracking-tight text-foreground md:text-[2.5rem] md:leading-[1.1]">
          {project.title}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{project.description}</p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y border-border py-3 text-sm text-muted-foreground">
          <time dateTime={project.createdAt} className="tabular-nums">
            {formatDate(project.createdAt)}
          </time>
          {hasLinks && (
            <ul aria-label="Project links" className="flex flex-wrap gap-x-5 gap-y-1">
              {validLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <li key={`${link.type}-${link.safeHref}`}>
                    <a
                      href={link.safeHref!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-foreground underline-offset-4 hover:underline"
                    >
                      <Icon className="size-3.5 text-muted-foreground" aria-hidden />
                      {link.type}
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {hasBadges && (
          <ul aria-label="Tags" className="mt-4 flex flex-wrap gap-2">
            {project.badge.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground"
              >
                {tag}
              </li>
            ))}
          </ul>
        )}
      </header>

      <MDXImageLightbox>
        {(project.video || project.image) && (
          <figure className="mt-8">
            {project.video ? (
              <video
                src={project.video}
                controls
                preload="metadata"
                playsInline
                className="aspect-video w-full rounded-md border border-border bg-muted object-cover"
              />
            ) : project.imageFit === "contain" ? (
              <div className="flex aspect-[2/1] items-center justify-center rounded-md border border-border bg-muted p-8">
                <Image
                  src={project.image!}
                  alt={project.title}
                  width={0}
                  height={0}
                  sizes="320px"
                  priority
                  className="h-full max-h-56 w-auto max-w-full object-contain"
                />
              </div>
            ) : (
              <Image
                src={project.image!}
                alt={project.title}
                width={0}
                height={0}
                sizes="(min-width: 768px) 672px, 100vw"
                priority
                placeholder="blur"
                blurDataURL={tinyBlurDataURL}
                className="h-auto max-h-[28rem] w-full rounded-md border border-border bg-muted object-cover object-top"
              />
            )}
          </figure>
        )}

        {hasFeatures && (
          <section className="mt-12" aria-labelledby="project-features">
            <SectionHeading id="project-features">Features</SectionHeading>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-foreground/80 marker:text-muted-foreground">
              {visibleFeatures.map((feature, i) => {
                const { label, detail } = splitFeature(shortenFeature(feature));
                return (
                  <li key={i}>
                    {label ? <span className="font-medium text-foreground">{label}: </span> : null}
                    {detail}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {hasGallery && (
          <section className="mt-12" aria-labelledby="project-gallery">
            <SectionHeading id="project-gallery">Gallery</SectionHeading>
            <div className="mt-3 grid gap-x-4 gap-y-6 sm:grid-cols-2">
              {galleryItems.map((media) => (
                <figure key={media.src}>
                  {isVideoSrc(media.src) ? (
                    <video
                      src={media.src}
                      controls
                      preload="metadata"
                      playsInline
                      className="aspect-[16/10] w-full rounded-md border border-border bg-muted object-cover"
                    />
                  ) : (
                    <div className="relative aspect-[16/10] overflow-hidden rounded-md border border-border bg-muted">
                      <Image
                        src={media.src}
                        alt={media.caption || media.alt}
                        fill
                        sizes="(min-width: 640px) 336px, 100vw"
                        placeholder="blur"
                        blurDataURL={tinyBlurDataURL}
                        className="object-cover object-top"
                      />
                    </div>
                  )}
                  {media.caption && (
                    <figcaption className="mt-2 text-sm text-muted-foreground">
                      {media.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        )}
      </MDXImageLightbox>

      <footer className="mt-16 border-t border-border pt-8">
        <section aria-labelledby="more-projects">
          <h2 id="more-projects" className="text-sm font-medium text-foreground">
            More projects
          </h2>
          <ul className="mt-3">
            {moreProjects.map((item) => (
              <li key={item.slug} className="border-b border-border/60 last:border-b-0">
                <Link
                  href={`/projects/${item.slug}`}
                  className="group grid gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[7rem_1fr]"
                >
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {formatDate(item.createdAt)}
                  </span>
                  <span className="text-sm text-foreground underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
                    {item.title}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <div className="mt-8 text-sm text-muted-foreground">
          <Link href="/projects" className="transition-colors hover:text-foreground">
            All projects
          </Link>
        </div>
      </footer>
    </article>
  );
}
