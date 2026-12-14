import Link from "next/link";

export type ChallengeListPost = {
  slug: string;
  title: string;
  summary: string;
  readingTime: number;
  tags: string[];
  difficulty?: string;
  points?: string;
  description?: string;
};

/**
 * Reads Difficulty and Points from the first markdown table in a writeup,
 * e.g. "| Category | Difficulty | Points | ... |".
 */
export function extractChallengeStats(content: string) {
  const rows = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("|"));
  if (rows.length < 3) return {};

  const cells = (row: string) =>
    row
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());
  const header = cells(rows[0]).map((cell) => cell.toLowerCase());
  const values = cells(rows[2]);
  const valueFor = (name: string) => {
    const index = header.indexOf(name);
    return index >= 0 && values[index] ? values[index] : undefined;
  };

  return { difficulty: valueFor("difficulty"), points: valueFor("points") };
}

/**
 * The organisers' challenge text: the first prose paragraph under a
 * "Challenge Information" heading, without code, tables, lists or markdown.
 */
export function extractChallengeDescription(content: string) {
  const lines = content.split(/\r?\n/);
  const start = lines.findIndex((line) => /^#{1,6}\s+Challenge Information\s*$/i.test(line.trim()));
  if (start < 0) return undefined;

  const section: string[] = [];
  let inFence = false;
  for (const line of lines.slice(start + 1)) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (/^#{1,6}\s/.test(trimmed) || /^-{3,}$/.test(trimmed)) break;
    section.push(trimmed);
  }

  const paragraphs = section
    .join("\n")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.split("\n").filter(Boolean))
    .filter((paragraphLines) => {
      const first = paragraphLines[0] ?? "";
      const text = paragraphLines.join(" ");
      return (
        first !== "" &&
        !/^[|*>-]|^\d+\./.test(first) &&
        !text.endsWith(":") &&
        !/no longer have the challenge description/i.test(text)
      );
    });

  const paragraph = paragraphs[0];
  if (!paragraph) return undefined;

  // A short first line with no punctuation is the challenge's own title line ("USB capture").
  if (paragraph.length > 1 && paragraph[0].length < 40 && !/[.!?,]$/.test(paragraph[0])) {
    paragraph.shift();
  }

  return paragraph
    .join(" ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function pointsOf(post: { points?: string }) {
  const value = Number.parseInt(post.points ?? "", 10);
  return Number.isNaN(value) ? undefined : value;
}

const numberFormatter = new Intl.NumberFormat("en-US");


const CATEGORIES = [
  "Crypto",
  "Forensics",
  "Steganography",
  "Misc",
  "OSINT",
  "Pwn",
  "Reverse Engineering",
  "Web",
  "Hardware",
  "Blockchain",
];

export function getChallengeCategory(tags: string[]) {
  return tags.find((tag) => CATEGORIES.includes(tag)) ?? "Other";
}

// Summaries like "Forensics challenge writeup from BSides Prishtina 2026." repeat
// what the grouping already says, so they are not shown.
function isPlaceholderSummary(summary: string) {
  return /challenge writeup from/i.test(summary);
}

/** Challenges grouped by category, largest group first, cheapest first inside; the board and prev/next links share this order. */
export function groupChallenges<T extends { tags: string[]; points?: string }>(posts: T[]) {
  const groups = new Map<string, T[]>();
  for (const post of posts) {
    const category = getChallengeCategory(post.tags);
    groups.set(category, [...(groups.get(category) ?? []), post]);
  }

  // Cheapest first within a category, like a CTF scoreboard; unscored ones last.
  for (const items of groups.values()) {
    items.sort((a, b) => (pointsOf(a) ?? Infinity) - (pointsOf(b) ?? Infinity));
  }

  return [...groups.entries()].sort(
    (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])
  );
}

function ChallengeTile({ post }: { post: ChallengeListPost }) {
  const points = pointsOf(post);
  const description =
    post.description ?? (post.summary && !isPlaceholderSummary(post.summary) ? post.summary : undefined);

  return (
    <li>
      <Link
        href={`/ctf-writeups/${post.slug}`}
        className="group flex h-full flex-col rounded-md border border-border p-4 transition-colors hover:border-foreground/30"
      >
        <span className="text-sm font-medium leading-snug text-foreground transition-colors underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
          {post.title}
        </span>
        {description && (
          <span className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
            {description}
          </span>
        )}
        <span className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-3 text-xs text-muted-foreground">
          {post.difficulty && <span>{post.difficulty}</span>}
          {points !== undefined && (
            <span className="whitespace-nowrap tabular-nums">{numberFormatter.format(points)} pts</span>
          )}
          <span className="whitespace-nowrap tabular-nums">{post.readingTime} min</span>
        </span>
      </Link>
    </li>
  );
}

export function ChallengeList({ posts }: { posts: ChallengeListPost[] }) {
  const groups = groupChallenges(posts);
  const totalPoints = posts.reduce((sum, post) => sum + (pointsOf(post) ?? 0), 0);

  return (
    <section className="mt-16" aria-labelledby="challenges-heading">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="challenges-heading" className="text-xl font-semibold tracking-tight text-foreground">
          Challenges
        </h2>
        <p className="flex gap-x-4 text-sm text-muted-foreground">
          <span>
            <span className="tabular-nums text-foreground">{posts.length}</span> solved
          </span>
          {totalPoints > 0 && (
            <span>
              <span className="tabular-nums text-foreground">{numberFormatter.format(totalPoints)}</span> pts
            </span>
          )}
        </p>
      </div>

      <div className="mt-8 space-y-10">
        {groups.map(([category, items]) => {
          const categoryPoints = items.reduce((sum, post) => sum + (pointsOf(post) ?? 0), 0);

          return (
            <section key={category} aria-label={category}>
              <div className="mb-3 flex items-baseline justify-between gap-4 border-b border-border pb-2">
                <h3 className="text-base font-medium text-foreground">{category}</h3>
                <span className="flex gap-x-4 text-sm tabular-nums text-muted-foreground">
                  <span>
                    {items.length} {items.length === 1 ? "challenge" : "challenges"}
                  </span>
                  {categoryPoints > 0 && <span>{numberFormatter.format(categoryPoints)} pts</span>}
                </span>
              </div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {items.map((post) => (
                  <ChallengeTile key={post.slug} post={post} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
}
