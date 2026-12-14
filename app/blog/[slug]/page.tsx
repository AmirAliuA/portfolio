import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

import { CustomMDX } from "@/components/mdx";
import { MDXImageLightbox } from "@/components/mdx/MDXImageLightbox";
import { BlogReadingProgress } from "@/components/blog/BlogReadingProgress";
import { ArticleToc } from "@/components/blog/ArticleToc";
import {
  extractPostDescription,
  extractTableOfContents,
  stripFirstMatchingImageFromContent,
} from "@/lib/blog-content";
import { getBlogListingPosts, getBlogPosts, getWriteupPosts } from "@/lib/getBlogs";
import { calculateReadingTime } from "@/lib/utils";
import { normalizeArticleBody } from "@/lib/article";
import { baseUrl } from "@/app/sitemap";
import { BlogPost, BlogPageProps } from "@/types/types";
import { tinyBlurDataURL } from "@/lib/image";
import { toSafeHttpUrl } from "@/lib/url-safety";
import { getBlogHreflangAlternates, getOpenGraphLocales } from "@/lib/blog-hreflang";
import { createDateFormatter } from "@/lib/dates";
import { notFoundMetadata } from "@/lib/notFoundMetadata";

const RELATED_POST_LIMIT = 3;

const dateFormatter = createDateFormatter({
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatPostDate(date: string) {
  return dateFormatter.format(new Date(`${date.slice(0, 10)}T00:00:00Z`));
}

function toAbsoluteImageUrl(image?: string) {
  if (!image) return undefined;
  if (image.startsWith("http://") || image.startsWith("https://")) {
    return toSafeHttpUrl(image);
  }

  const absolute = image.startsWith("/") ? `${baseUrl}${image}` : `${baseUrl}/${image}`;
  return toSafeHttpUrl(absolute);
}

function toNormalizedTagSet(tags: string[] | undefined) {
  return new Set((tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean));
}

function getRelatedPosts(currentPost: BlogPost) {
  const currentGroupKey = currentPost.metadata.translationKey ?? currentPost.slug;
  const currentLanguage = currentPost.metadata.language ?? "en";
  const currentTags = toNormalizedTagSet(currentPost.metadata.tags);

  const scored = getBlogListingPosts()
    .filter((candidate) => candidate.metadata.public !== false)
    .filter((candidate) => candidate.slug !== currentPost.slug)
    .filter((candidate) => (candidate.metadata.translationKey ?? candidate.slug) !== currentGroupKey)
    .map((candidate) => {
      const candidateTags = toNormalizedTagSet(candidate.metadata.tags);
      const sharedTagCount = [...currentTags].filter((tag) => candidateTags.has(tag)).length;
      const languageBonus = (candidate.metadata.language ?? "en") === currentLanguage ? 0.5 : 0;
      const score = sharedTagCount + languageBonus;

      return {
        post: candidate as BlogPost,
        score,
        sharedTagCount,
        publishedAt: new Date(candidate.metadata.publishedAt).getTime(),
      };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.publishedAt - a.publishedAt;
    });

  if (!scored.length) return [];

  const sameLanguage = scored.filter((item) => (item.post.metadata.language ?? "en") === currentLanguage);
  const languagePool = sameLanguage.length > 0 ? sameLanguage : scored;

  const withSharedTags = languagePool.filter((item) => item.sharedTagCount > 0);
  const finalPool = withSharedTags.length > 0 ? withSharedTags : languagePool;

  return finalPool.slice(0, RELATED_POST_LIMIT).map((item) => item.post);
}

export async function generateStaticParams() {
  const posts = getBlogPosts();

  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: BlogPageProps) {
  const { slug } = await params;
  const posts = getBlogPosts();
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
  const ogTitle = `${title} | Blog | Amir Aliu`;
  const ogImage =
    absoluteImage ??
    `${baseUrl}/og?title=${encodeURIComponent(
      ogTitle
    )}&description=${encodeURIComponent(socialDescription)}`;

  const languageAlternates = getBlogHreflangAlternates(post as BlogPost, baseUrl);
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
      url: `${baseUrl}/blog/${post.slug}`,
      images: [{ url: ogImage, alt: `${title} preview image` }],
      locale: openGraphLocales.locale,
      alternateLocale: openGraphLocales.alternateLocale,
      authors: ["Amir Aliu"],
      section: "Blog",
      tags: post.metadata.tags ?? [],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: socialDescription,
      images: [ogImage],
    },
    alternates: {
      canonical: `${baseUrl}/blog/${post.slug}`,
      languages: languageAlternates,
    },
  };
}

export default async function Blog({ params }: BlogPageProps) {
  const { slug } = await params;
  const post = getBlogPosts().find((entry) => entry.slug === slug) as BlogPost | undefined;

  if (!post) {
    const writeup = getWriteupPosts().find((entry) => entry.slug === slug);
    if (writeup) redirect(`/ctf-writeups/${slug}`);
    notFound();
  }

  const readingTime = calculateReadingTime(post.content);
  const currentLanguage = post.metadata.language ?? "en";
  const englishSlug =
    post.metadata.translationSlugs?.en ?? (currentLanguage === "en" ? post.slug : undefined);
  const albanianSlug =
    post.metadata.translationSlugs?.al ?? (currentLanguage === "al" ? post.slug : undefined);
  const hasLanguageSwitch = Boolean(englishSlug && albanianSlug);
  const contentForRender = normalizeArticleBody(
    stripFirstMatchingImageFromContent(post.content, post.metadata.image)
  );
  const tableOfContents = extractTableOfContents(contentForRender).filter(
    (item) => item.level === 2 || item.level === 3
  );
  const safeDescription =
    post.metadata.description ?? post.metadata.summary ?? extractPostDescription(post.content);
  const relatedPosts = getRelatedPosts(post);
  const heroFit = post.metadata.heroFit ?? "contain";

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://amiraliu.vercel.app",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: "https://amiraliu.vercel.app/blog",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.metadata.title,
        item: `${baseUrl}/blog/${post.slug}`,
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
    url: `${baseUrl}/blog/${post.slug}`,
    author: {
      "@type": "Person",
      name: "Amir Aliu",
      url: "https://amiraliu.vercel.app",
    },
    mainEntityOfPage: `${baseUrl}/blog/${post.slug}`,
    keywords: (post.metadata.tags ?? []).join(", "),
    inLanguage: currentLanguage === "al" ? "sq-AL" : "en-US",
  };

  const postUrl = `${baseUrl}/blog/${post.slug}`;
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

  // A summary that only repeats the title adds nothing under it.
  const summary = post.metadata.summary?.trim();
  const showSummary =
    summary && !post.metadata.title.toLowerCase().includes(summary.toLowerCase());
  const tags = post.metadata.tags ?? [];

  return (
    <>
      {/* Outside the translated wrapper: a transform would pin this "fixed" bar to the wrapper. */}
      <BlogReadingProgress />
      <div className="blog-post-route relative w-full lg:left-1/2 lg:w-[min(100vw-2rem,72rem)] lg:-translate-x-1/2">
        <div className="mx-auto grid max-w-[64rem] gap-16 xl:grid-cols-[minmax(0,1fr)_13rem]">
          <article data-blog-post="true" className="mx-auto w-full min-w-0 max-w-[46rem] pb-16">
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

            <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
              <Link href="/blog" className="transition-colors hover:text-foreground">
                Blog
              </Link>
            </nav>

            <header className="mt-5">
              <h1 className="text-3xl font-semibold leading-tight tracking-tight text-foreground md:text-[2.75rem] md:leading-[1.1]">
                {post.metadata.title}
              </h1>
              {showSummary && (
                <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{summary}</p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y border-border py-3 text-sm text-muted-foreground">
                <p className="flex flex-wrap gap-x-4 gap-y-1">
                  <span>{formatPostDate(post.metadata.publishedAt)}</span>
                  <span>{readingTime} min read</span>
                </p>
                {hasLanguageSwitch && (
                  <div
                    role="group"
                    aria-label="Language"
                    className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border p-0.5 text-xs"
                  >
                    {[
                      { code: "en", label: "English", slug: englishSlug, lang: "en" },
                      { code: "al", label: "Shqip", slug: albanianSlug, lang: "sq" },
                    ].map((option) => {
                      const active = currentLanguage === option.code;
                      return (
                        <Link
                          key={option.code}
                          href={`/blog/${option.slug}`}
                          hrefLang={option.lang}
                          lang={option.lang}
                          aria-current={active ? "page" : undefined}
                          className={`rounded-full px-3 py-1 transition-colors ${
                            active
                              ? "bg-foreground font-medium text-background"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {option.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              {tags.length > 0 && (
                <ul aria-label="Tags" className="mt-4 flex flex-wrap gap-2">
                  {tags.map((tag) => (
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

            {/* One viewer for the hero and every image in the post. */}
            <MDXImageLightbox>
            {post.metadata.image && (
              <figure className="mt-10 overflow-hidden rounded-lg border border-border bg-muted/30">
                {heroFit === "cover" ? (
                  <Image
                    src={post.metadata.image}
                    alt={post.metadata.title}
                    width={1600}
                    height={900}
                    sizes="(min-width: 768px) 736px, 100vw"
                    className="h-auto w-full object-cover"
                    placeholder="blur"
                    blurDataURL={tinyBlurDataURL}
                    priority
                  />
                ) : (
                  // Logos and small images keep their own size instead of being stretched.
                  <span className="flex items-center justify-center px-6 py-10">
                    <Image
                      src={post.metadata.image}
                      alt={post.metadata.title}
                      width={0}
                      height={0}
                      sizes="736px"
                      className="h-auto max-h-[20rem] w-auto max-w-full"
                      priority
                    />
                  </span>
                )}
              </figure>
            )}

            <div
              data-blog-content="true"
              className="article-body prose mt-12 max-w-none prose-neutral dark:prose-invert"
            >
              <CustomMDX source={contentForRender} lightbox={false} />
            </div>
            </MDXImageLightbox>

            <footer className="mt-16 border-t border-border pt-8">
              {relatedPosts.length > 0 && (
                <section aria-labelledby="more-writing">
                  <h2 id="more-writing" className="text-sm font-medium text-foreground">
                    More blog posts
                  </h2>
                  <ul className="mt-3">
                    {relatedPosts.map((relatedPost) => (
                      <li key={relatedPost.slug} className="border-b border-border/60 last:border-b-0">
                        <Link
                          href={`/blog/${relatedPost.slug}`}
                          className="group grid gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[7rem_1fr]"
                        >
                          <span className="text-sm tabular-nums text-muted-foreground">
                            {formatPostDate(relatedPost.metadata.publishedAt)}
                          </span>
                          <span className="text-sm text-foreground transition-colors underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
                            {relatedPost.metadata.title}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
                <Link href="/blog" className="transition-colors hover:text-foreground">
                  All posts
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
              <ArticleToc items={tableOfContents} />
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
