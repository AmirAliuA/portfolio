import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { extractChallengeStats } from '@/components/writeups/ChallengeList';
import { getWriteupChallengePosts, getWriteupListingPosts } from '@/lib/getBlogs';
import { shortEventTitle } from '@/lib/ctf';
import { baseUrl } from '@/app/sitemap';
import { createDateFormatter } from '@/lib/dates';

export const metadata: Metadata = {
  title: 'CTF Writeups',
  description:
    'CTF writeups from competitions I participate in solo or with the KSAL Cyber Team.',
  keywords: [
    'Writeups',
    'CTF writeups',
    'Cybersecurity',
    'KSAL Cyber Team',
    'Amir Aliu writeups',
  ],
  openGraph: {
    title: 'CTF Writeups | Amir Aliu',
    description:
      'CTF writeups from competitions I participate in solo or with the KSAL Cyber Team.',
    url: 'https://amiraliu.vercel.app/ctf-writeups',
    siteName: 'Amir Aliu Portfolio',
    images: [
      {
        url: 'https://amiraliu.vercel.app/og?title=CTF%20Writeups%20%7C%20Amir%20Aliu&description=CTF%20writeups%20from%20solo%20and%20KSAL%20Cyber%20Team%20competitions',
        width: 1200,
        height: 630,
        alt: 'Amir Aliu CTF writeups',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CTF Writeups | Amir Aliu',
    description: 'CTF writeups from solo and KSAL Cyber Team competitions.',
    images: [
      'https://amiraliu.vercel.app/og?title=CTF%20Writeups%20%7C%20Amir%20Aliu&description=CTF%20writeups%20from%20solo%20and%20KSAL%20Cyber%20Team%20competitions',
    ],
  },
  alternates: {
    canonical: 'https://amiraliu.vercel.app/ctf-writeups',
  },
};

const dateFormatter = createDateFormatter({
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const numberFormatter = new Intl.NumberFormat('en-US');

function getEvents() {
  return getWriteupListingPosts()
    .sort(
      (a, b) =>
        new Date(b.metadata.publishedAt).getTime() - new Date(a.metadata.publishedAt).getTime()
    )
    .map((post) => {
      const challenges = getWriteupChallengePosts(post.slug);
      const points = challenges.reduce((sum, challenge) => {
        const value = Number.parseInt(extractChallengeStats(challenge.content).points ?? '', 10);
        return sum + (Number.isNaN(value) ? 0 : value);
      }, 0);
      return { post, challengeCount: challenges.length, points };
    });
}

export default function Page() {
  const events = getEvents();
  const posts = events.map((event) => event.post);
  const totalChallenges = events.reduce((sum, event) => sum + event.challengeCount, 0);
  const podiums = events.filter((event) => /^(1st|2nd|3rd)\b/i.test(event.post.metadata.placement ?? '')).length;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'CTF Writeups',
    description: 'CTF writeups from competitions I participate in solo or with the KSAL Cyber Team.',
    url: `${baseUrl}/ctf-writeups`,
    hasPart: posts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.metadata.title,
      url: `${baseUrl}/ctf-writeups/${post.slug}`,
      datePublished: post.metadata.publishedAt,
      keywords: (post.metadata.tags ?? []).join(', '),
    })),
  };

  const stats = [
    { value: events.length, label: events.length === 1 ? 'event' : 'events' },
    { value: totalChallenges, label: 'challenge writeups' },
    { value: podiums, label: podiums === 1 ? 'podium finish' : 'podium finishes' },
  ].filter((stat) => stat.value > 0);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div>
        <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">CTF Writeups</h1>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            CTFs I&apos;ve competed in with the{' '}
            <a
              href="https://www.ksal.team/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 transition-colors hover:text-foreground"
            >
              KSAL Cyber Team
            </a>
            , and how I solved each challenge.
          </p>
          <ul aria-label="Summary" className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            {stats.map((stat) => (
              <li key={stat.label} className="whitespace-nowrap">
                <span className="font-medium tabular-nums text-foreground">{stat.value}</span> {stat.label}
              </li>
            ))}
          </ul>
        </header>

        <ul className="border-t border-border">
          {events.map(({ post, challengeCount, points }) => {
            const { placement, image, summary, publishedAt, title } = post.metadata;

            return (
              <li key={post.slug} className="border-b border-border">
                <Link href={`/ctf-writeups/${post.slug}`} className="group flex items-start gap-4 py-5">
                  <span className="relative block size-14 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                    {image && <Image src={image} alt="" fill sizes="56px" className="object-cover" />}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-4">
                      <span className="text-base font-medium text-foreground transition-colors underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
                        {shortEventTitle(title)}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {dateFormatter.format(new Date(`${publishedAt.slice(0, 10)}T00:00:00Z`))}
                      </span>
                    </span>
                    {summary && (
                      <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{summary}</span>
                    )}
                    <span className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {placement && <span className="font-medium text-foreground">{placement}</span>}
                      <span className="tabular-nums">
                        {challengeCount} {challengeCount === 1 ? 'challenge' : 'challenges'}
                      </span>
                      {points > 0 && <span className="tabular-nums">{numberFormatter.format(points)} pts</span>}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
