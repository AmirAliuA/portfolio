import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";

import { CustomMDX } from "@/components/mdx";
import { MDXImageLightbox } from "@/components/mdx/MDXImageLightbox";
import { BlogReadingProgress } from "@/components/blog/BlogReadingProgress";
import {
  ChallengeList,
  extractChallengeDescription,
  extractChallengeStats,
  getChallengeCategory,
  groupChallenges,
} from "@/components/writeups/ChallengeList";
import {
  extractPostDescription,
  extractTableOfContents,
  stripFirstMatchingImageFromContent,
} from "@/lib/blog-content";
import { getWriteupChallengePosts, getWriteupPosts } from "@/lib/getBlogs";
import { parseChallengeWriteup, shortEventTitle } from "@/lib/ctf";
import { ArticleToc } from "@/components/blog/ArticleToc";
import { calculateReadingTime } from "@/lib/utils";
import { baseUrl } from "@/app/sitemap";
import { BlogPost, WriteupPageProps } from "@/types/types";
import { tinyBlurDataURL } from "@/lib/image";
import { toSafeHttpUrl } from "@/lib/url-safety";
import { getBlogHreflangAlternates, getOpenGraphLocales } from "@/lib/blog-hreflang";
import { createDateFormatter } from "@/lib/dates";
import { notFoundMetadata } from "@/lib/notFoundMetadata";

function toAbsoluteImageUrl(image?: string) {
  if (!image) return undefined;
  if (image.startsWith("http://") || image.startsWith("https://")) {
    return toSafeHttpUrl(image);
  }

  const absolute = image.startsWith("/") ? `${baseUrl}${image}` : `${baseUrl}/${image}`;
  return toSafeHttpUrl(absolute);
}

const dateFormatter = createDateFormatter({
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatWriteupDate(date: string) {
  return dateFormatter.format(new Date(`${date.slice(0, 10)}T00:00:00Z`));
}

// Static class names so Tailwind can see them.
const FACT_COLUMNS = ["", "sm:grid-cols-1", "sm:grid-cols-2", "sm:grid-cols-3", "sm:grid-cols-4"];

function displayHost(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  const safeHref = toSafeHttpUrl(href);
  if (!safeHref) return <>{children}</>;

  return (
    <a
      href={safeHref}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-foreground underline-offset-4 hover:underline"
    >
      {children}
      <ArrowUpRight className="size-3 text-muted-foreground" aria-hidden />
    </a>
  );
}

export async function generateStaticParams() {
  const posts = getWriteupPosts();

  return posts.map((post) => ({
    slug: post.slug.split("/"),
  }));
}

export async function generateMetadata({ params }: WriteupPageProps) {
  const { slug: slugParts } = await params;
  const slug = slugParts.join("/");
  const posts = getWriteupPosts();
  const post = posts.find((entry) => entry.slug === slug);

  if (!post) return notFoundMetadata;

  const {
    title,
    publishedAt: publishedTime,
    summary,
    description,
    image,
  } = post.metadata;

  const safeDescription = description ?? summary ?? extractPostDescription(post.content);
  const socialDescription =
    safeDescription.length > 180 ? `${safeDescription.slice(0, 177).trimEnd()}...` : safeDescription;
  const absoluteImage = toAbsoluteImageUrl(image);
  const ogTitle = `${title} | CTF Writeups | Amir Aliu`;
  const ogImage =
    absoluteImage ??
    `${baseUrl}/og?title=${encodeURIComponent(
      ogTitle
    )}&description=${encodeURIComponent(socialDescription)}`;

  const languageAlternates = getBlogHreflangAlternates(post as BlogPost, baseUrl, "/ctf-writeups");
  const openGraphLocales = getOpenGraphLocales(post as BlogPost);

  return {
    title,
    description: safeDescription,
    keywords: post.metadata.tags,
    openGraph: {
      title: ogTitle,
      description: socialDescription,
      type: "article",
      publishedTime,
      url: `${baseUrl}/ctf-writeups/${post.slug}`,
      images: [{ url: ogImage, alt: `${title} preview image` }],
      locale: openGraphLocales.locale,
      alternateLocale: openGraphLocales.alternateLocale,
      authors: ["Amir Aliu"],
      section: "CTF Writeups",
      tags: post.metadata.tags ?? [],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: socialDescription,
      images: [ogImage],
    },
    alternates: {
      canonical: `${baseUrl}/ctf-writeups/${post.slug}`,
      languages: languageAlternates,
    },
  };
}

export default async function Writeup({ params }: WriteupPageProps) {
  const { slug: slugParts } = await params;
  const slug = slugParts.join("/");
  const posts = getWriteupPosts();
  const post = posts.find((entry) => entry.slug === slug) as BlogPost | undefined;

  if (!post) notFound();

  const isChallenge = slug.includes("/");
  const eventSlug = slug.split("/")[0];
  const eventPost = isChallenge
    ? (posts.find((entry) => entry.slug === eventSlug) as BlogPost | undefined)
    : post;
  const eventTitle = eventPost ? shortEventTitle(eventPost.metadata.title) : eventSlug;

  const readingTime = calculateReadingTime(post.content);
  const currentLanguage = post.metadata.language ?? "en";
  const safeDescription =
    post.metadata.description ?? post.metadata.summary ?? extractPostDescription(post.content);

  const challenges = getWriteupChallengePosts(eventSlug).map((challengePost) => ({
    slug: challengePost.slug,
    title: challengePost.metadata.title,
    summary: challengePost.metadata.summary ?? challengePost.metadata.description ?? "",
    readingTime: challengePost.metadata.readingTime ?? calculateReadingTime(challengePost.content),
    tags: challengePost.metadata.tags ?? [],
    ...extractChallengeStats(challengePost.content),
    description: extractChallengeDescription(challengePost.content),
  }));

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://amiraliu.vercel.app" },
      {
        "@type": "ListItem",
        position: 2,
        name: "CTF Writeups",
        item: `${baseUrl}/ctf-writeups`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.metadata.title,
        item: `${baseUrl}/ctf-writeups/${post.slug}`,
      },
    ],
  };

  const absoluteImage = toAbsoluteImageUrl(post.metadata.image);
  const ogImage =
    absoluteImage ??
    `${baseUrl}/og?title=${encodeURIComponent(
      post.metadata.title
    )}&description=${encodeURIComponent(safeDescription)}`;

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.metadata.title,
    datePublished: post.metadata.publishedAt,
    dateModified: post.metadata.publishedAt,
    description: safeDescription,
    image: ogImage,
    url: `${baseUrl}/ctf-writeups/${post.slug}`,
    author: { "@type": "Person", name: "Amir Aliu", url: "https://amiraliu.vercel.app" },
    mainEntityOfPage: `${baseUrl}/ctf-writeups/${post.slug}`,
    keywords: (post.metadata.tags ?? []).join(", "),
    inLanguage: currentLanguage === "al" ? "sq-AL" : "en-US",
  };

  const schemas = (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
    </>
  );

  if (!isChallenge) {
    // Event page: logo + details, the intro, then every challenge grouped by category.
    const { organizer, organizerUrl, team, teamUrl, placement, platform, ctftime } = post.metadata;
    const details = [
      { label: "Date", value: formatWriteupDate(post.metadata.publishedAt) },
      placement && { label: "Result", value: placement },
      team && {
        label: "Team",
        value: teamUrl ? <ExternalLink href={teamUrl}>{team}</ExternalLink> : team,
      },
      organizer && {
        label: "Organizer",
        value: organizerUrl ? <ExternalLink href={organizerUrl}>{organizer}</ExternalLink> : organizer,
      },
      platform && {
        label: "Platform",
        value: <ExternalLink href={platform}>{displayHost(platform)}</ExternalLink>,
      },
      ctftime && {
        label: "CTFtime",
        value: <ExternalLink href={ctftime}>{displayHost(ctftime)}</ExternalLink>,
      },
    ].filter(Boolean) as { label: string; value: React.ReactNode }[];

    const intro = stripFirstMatchingImageFromContent(post.content, post.metadata.image).trim();

    return (
      <article data-blog-post="true">
        {schemas}

        <Link
          href="/ctf-writeups"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          CTF Writeups
        </Link>

        <header className="mt-3 flex items-start justify-between gap-6">
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">{eventTitle}</h1>
            {post.metadata.summary && (
              <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                {post.metadata.summary}
              </p>
            )}
          </div>
          {post.metadata.image && (
            <span className="relative block size-16 shrink-0 overflow-hidden rounded-md border border-border bg-muted sm:size-20">
              <Image
                src={post.metadata.image}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
                placeholder="blur"
                blurDataURL={tinyBlurDataURL}
                priority
              />
            </span>
          )}
        </header>

        <dl className="mt-8 grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
          {details.map((detail) => (
            <div key={detail.label} className="contents">
              <dt className="text-muted-foreground">{detail.label}</dt>
              <dd className="min-w-0 text-foreground">{detail.value}</dd>
            </div>
          ))}
        </dl>

        {intro && (
          <div
            data-blog-content="true"
            className="prose mt-10 max-w-none prose-neutral dark:prose-invert"
          >
            <CustomMDX source={intro} />
          </div>
        )}

        {challenges.length > 0 && <ChallengeList posts={challenges} />}
      </article>
    );
  }

  // Challenge page: details row, the organisers' brief, the writeup, then the flag.
  const writeup = parseChallengeWriteup(post.content);
  const category = getChallengeCategory(post.metadata.tags ?? []);
  const facts =
    writeup.facts.length > 0
      ? writeup.facts
      : category !== "Other"
        ? [{ label: "Category", value: category }]
        : [];
  const ordered = groupChallenges(challenges).flatMap(([, items]) => items);
  const position = ordered.findIndex((challenge) => challenge.slug === post.slug);
  const previous = position > 0 ? ordered[position - 1] : undefined;
  const next = position >= 0 && position < ordered.length - 1 ? ordered[position + 1] : undefined;

  const tocItems = [
    ...(writeup.brief ? [{ id: "challenge", text: "The challenge", level: 2 }] : []),
    ...extractTableOfContents(writeup.body).filter((item) => item.level === 2 || item.level === 3),
    ...(writeup.flag ? [{ id: "flag", text: "Flag", level: 2 }] : []),
  ];

  const postUrl = `${baseUrl}/ctf-writeups/${post.slug}`;
  const shareLinks = [
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        post.metadata.title
      )}&url=${encodeURIComponent(postUrl)}`,
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(postUrl)}`,
    },
  ];

  return (
    <>
    {/* Outside the translated wrapper: a transform would pin this "fixed" bar to the wrapper. */}
    <BlogReadingProgress />
    <div className="blog-post-route relative w-full lg:left-1/2 lg:w-[min(100vw-2rem,72rem)] lg:-translate-x-1/2">
      <div className="mx-auto grid max-w-[64rem] gap-16 xl:grid-cols-[minmax(0,1fr)_13rem]">
        <article data-blog-post="true" className="mx-auto w-full min-w-0 max-w-[46rem] pb-16">
          {schemas}

          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <Link href="/ctf-writeups" className="transition-colors hover:text-foreground">
              CTF Writeups
            </Link>
            <span className="px-2 text-muted-foreground/50">/</span>
            <Link href={`/ctf-writeups/${eventSlug}`} className="transition-colors hover:text-foreground">
              {eventTitle}
            </Link>
          </nav>

          <header className="mt-5">
            <h1 className="text-4xl font-semibold tracking-tight text-foreground md:text-5xl">
              {post.metadata.title}
            </h1>
            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span>{formatWriteupDate(post.metadata.publishedAt)}</span>
              <span>{readingTime} min read</span>
            </p>

            {facts.length > 0 && (
              <dl
                className={`mt-8 grid grid-cols-2 gap-x-6 border-y border-border ${
                  FACT_COLUMNS[Math.min(facts.length, 4)]
                }`}
              >
                {facts.map((fact) => (
                  <div key={fact.label} className="min-w-0 py-4">
                    <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                    <dd className="mt-1 break-words text-sm font-medium text-foreground">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {writeup.topics.length > 0 && (
              <ul aria-label="Topics" className="mt-4 flex flex-wrap gap-2">
                {writeup.topics.map((topic) => (
                  <li
                    key={topic}
                    className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground"
                  >
                    {topic}
                  </li>
                ))}
              </ul>
            )}
          </header>

          {/* One viewer for every image in the brief and the writeup. */}
          <MDXImageLightbox>
          {writeup.brief && (
            <section aria-labelledby="challenge" className="mt-12">
              <h2 id="challenge" className="scroll-mt-24 text-sm font-medium text-muted-foreground">
                The challenge
              </h2>
              <div className="ctf-brief prose mt-3 max-w-none border-l-2 border-foreground/20 pl-5 prose-neutral dark:prose-invert">
                <CustomMDX source={writeup.brief} lightbox={false} />
              </div>
            </section>
          )}

          <div
            data-blog-content="true"
            className="article-body prose mt-12 max-w-none prose-neutral dark:prose-invert"
          >
            <CustomMDX source={writeup.body} lightbox={false} />
          </div>
          </MDXImageLightbox>

          {writeup.flag && (
            <section aria-labelledby="flag" className="mt-14">
              <h2 id="flag" className="scroll-mt-24 text-xl font-semibold tracking-tight text-foreground">
                Flag
              </h2>
              <p className="mt-4 select-all break-all rounded-md border border-border bg-muted/40 px-4 py-3 font-mono text-sm text-foreground">
                {writeup.flag}
              </p>
            </section>
          )}

          <footer className="mt-16 border-t border-border pt-6">
            {(previous || next) && (
              <nav aria-label="More challenges" className="grid gap-4 sm:grid-cols-2">
                {previous ? (
                  <Link href={`/ctf-writeups/${previous.slug}`} className="group block">
                    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      <ArrowLeft className="size-3.5" aria-hidden />
                      Previous
                    </span>
                    <span className="mt-1 block text-sm text-foreground transition-colors underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
                      {previous.title}
                    </span>
                  </Link>
                ) : (
                  <span />
                )}
                {next && (
                  <Link href={`/ctf-writeups/${next.slug}`} className="group block sm:text-right">
                    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      Next
                      <ArrowRight className="size-3.5" aria-hidden />
                    </span>
                    <span className="mt-1 block text-sm text-foreground transition-colors underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
                      {next.title}
                    </span>
                  </Link>
                )}
              </nav>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
              <Link href={`/ctf-writeups/${eventSlug}`} className="transition-colors hover:text-foreground">
                All {eventTitle} challenges
              </Link>
              <span className="flex items-center gap-4">
                Share
                {shareLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-foreground underline-offset-4 hover:underline"
                  >
                    {link.label}
                  </a>
                ))}
              </span>
            </div>
          </footer>
        </article>

        <aside className="hidden pt-24 xl:block">
            <div className="sticky top-24">
            <ArticleToc items={tocItems} />
          </div>
        </aside>
      </div>
    </div>
    </>
  );
}
