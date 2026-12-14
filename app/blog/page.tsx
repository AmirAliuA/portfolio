import Image from 'next/image';
import Link from 'next/link';
import { Metadata } from 'next';
import { getBlogListingPosts } from "@/lib/getBlogs";
import { tinyBlurDataURL } from '@/lib/image';
import { baseUrl } from '@/app/sitemap';
import type { BlogPost } from '@/types/types';
import { createDateFormatter } from '@/lib/dates';

export const metadata: Metadata = {
  title: 'Blog',
  description:
    'Read articles about web development, programming, technology, and hands-on security research.',
  keywords: [
    'Blog',
    'Cybersecurity research',
    'Next.js tutorials',
    'Amir Aliu articles',
  ],
  openGraph: {
    title: 'Blog | Amir Aliu',
    description:
      'Read articles about web development, programming, and technology by Amir Aliu.',
    url: 'https://amiraliu.vercel.app/blog',
    siteName: 'Amir Aliu Portfolio',
    images: [
      {
        url: 'https://amiraliu.vercel.app/og?title=Blog%20%7C%20Amir%20Aliu&description=Read%20articles%20about%20web%20development%2C%20programming%2C%20and%20technology',
        width: 1200,
        height: 630,
        alt: 'Amir Aliu Blog',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blog | Amir Aliu',
    description: 'Read articles about web development, programming, and technology.',
    images: [
      'https://amiraliu.vercel.app/og?title=Blog%20%7C%20Amir%20Aliu&description=Read%20articles%20about%20web%20development%2C%20programming%2C%20and%20technology',
    ],
  },
  alternates: {
    canonical: 'https://amiraliu.vercel.app/blog',
  },
};

const INTRO = 'Security research, things I build, and notes from the events I go to.';

const fullDate = createDateFormatter({
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const toDate = (value: string) => new Date(`${value.slice(0, 10)}T00:00:00Z`);

/** The summary only adds something when it isn't a copy of the title. */
function blurb(post: BlogPost) {
  const text = (post.metadata.description ?? post.metadata.summary ?? '').trim();
  if (!text) return null;
  const plain = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return plain(post.metadata.title).includes(plain(text)) ? null : text;
}

/** Link to the Albanian version when the post has one. */
function albanianSlug(post: BlogPost) {
  if (post.metadata.language === 'al') return null;
  return post.metadata.translationSlugs?.al ?? null;
}

function PostThumbnail({ post, priority }: { post: BlogPost; priority: boolean }) {
  const { image, heroFit } = post.metadata;
  if (!image) return null;

  // Wide photos and diagrams fill the frame.
  if (heroFit === 'cover') {
    return (
      <Image
        src={image}
        alt=""
        fill
        sizes="(min-width: 672px) 320px, 50vw"
        priority={priority}
        placeholder="blur"
        blurDataURL={tinyBlurDataURL}
        className="object-cover object-top"
      />
    );
  }

  // Logos and screenshots sit inside the frame at up to their own size, never stretched.
  return (
    <span className="absolute inset-0 flex items-center justify-center p-5">
      <Image
        src={image}
        alt=""
        width={0}
        height={0}
        sizes="320px"
        priority={priority}
        className="h-auto max-h-full w-auto max-w-full"
      />
    </span>
  );
}

function PostTile({ post, priority }: { post: BlogPost; priority: boolean }) {
  const text = blurb(post);
  const translation = albanianSlug(post);

  return (
    <li>
      <Link href={`/blog/${post.slug}`} className="group block">
        <span className="relative block aspect-video overflow-hidden rounded-md border border-border bg-muted transition-colors group-hover:border-foreground/30">
          <PostThumbnail post={post} priority={priority} />
        </span>
        <span className="mt-2.5 block text-sm font-medium leading-snug text-foreground transition-colors underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
          {post.metadata.title}
        </span>
        {text && (
          <span className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{text}</span>
        )}
        <span className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          <time dateTime={post.metadata.publishedAt} className="tabular-nums">
            {fullDate.format(toDate(post.metadata.publishedAt))}
          </time>
          {post.metadata.readingTime ? (
            <span className="tabular-nums">{post.metadata.readingTime} min read</span>
          ) : null}
        </span>
      </Link>
      {translation && (
        <Link
          href={`/blog/${translation}`}
          lang="sq"
          className="mt-1.5 inline-block text-xs text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
        >
          Lexo në shqip
        </Link>
      )}
    </li>
  );
}

export default function Page() {
  const posts = getBlogListingPosts().sort(
    (a, b) => toDate(b.metadata.publishedAt).getTime() - toDate(a.metadata.publishedAt).getTime()
  );

  const translated = posts.filter((post) => albanianSlug(post)).length;
  const firstYear = posts.length ? toDate(posts[posts.length - 1].metadata.publishedAt).getUTCFullYear() : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Blog Articles',
    description: INTRO,
    url: `${baseUrl}/blog`,
    hasPart: posts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.metadata.title,
      url: `${baseUrl}/blog/${post.slug}`,
      datePublished: post.metadata.publishedAt,
      keywords: (post.metadata.tags ?? []).join(', '),
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div>
        <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Blog</h1>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">{INTRO}</p>
          <ul aria-label="Summary" className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <li className="whitespace-nowrap">
              <span className="font-medium tabular-nums text-foreground">{posts.length}</span>{' '}
              {posts.length === 1 ? 'post' : 'posts'}
            </li>
            {translated > 0 && (
              <li className="whitespace-nowrap">
                <span className="font-medium tabular-nums text-foreground">{translated}</span> also in Albanian
              </li>
            )}
            {firstYear && (
              <li className="whitespace-nowrap">
                Writing since <span className="font-medium tabular-nums text-foreground">{firstYear}</span>
              </li>
            )}
          </ul>
        </header>

        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5">
          {posts.map((post, index) => (
            <PostTile key={post.slug} post={post} priority={index < 2} />
          ))}
        </ul>
      </div>
    </>
  );
}
