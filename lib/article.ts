/**
 * Tidies post markdown for the article layout: drops "---" rules between sections and,
 * when the post uses "#" for its sections, moves every heading down one level so the
 * page title stays the only h1. Code fences are left alone.
 */
export function normalizeArticleBody(content: string) {
  const lines = content.replace(/^﻿/, "").split(/\r?\n/);
  const isFenceAt: boolean[] = [];
  let inFence = false;

  for (const line of lines) {
    const trimmed = line.trim();
    const fenceLine = trimmed.startsWith("```");
    isFenceAt.push(inFence || fenceLine);
    if (fenceLine) inFence = !inFence;
  }

  const headingLevels = lines
    .map((line, index) => (isFenceAt[index] ? null : line.trim().match(/^(#{1,6})\s/)))
    .filter((match): match is RegExpMatchArray => Boolean(match))
    .map((match) => match[1].length);
  const shift = headingLevels.length > 0 && Math.min(...headingLevels) === 1 ? 1 : 0;

  return lines
    .flatMap((line, index) => {
      if (isFenceAt[index]) return [line];
      const trimmed = line.trim();
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) return [];
      const heading = trimmed.match(/^(#{1,6})(\s.*)$/);
      if (heading && shift) return [`${"#".repeat(Math.min(heading[1].length + shift, 6))}${heading[2]}`];
      return [line];
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
