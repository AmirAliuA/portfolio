/** "BSides Prishtina 2026 CTF Writeups" -> "BSides Prishtina 2026" */
export function shortEventTitle(title: string) {
  return title.replace(/\s+CTF\s+Writeups?$/i, "").trim();
}

export type ChallengeFact = { label: string; value: string };

export type ParsedChallengeWriteup = {
  /** Category, Difficulty, Points and the like, from the writeup's info table or list. */
  facts: ChallengeFact[];
  /** Topics in brackets after the category, e.g. "Forensics (DNS, pcap)" gives ["DNS", "pcap"]. */
  topics: string[];
  /** The organisers' challenge text, as markdown. */
  brief?: string;
  /** The flag, when the writeup ends with a "Flag" section holding only a code block. */
  flag?: string;
  /** Everything else, ready to render. */
  body: string;
};

type Section = { heading?: string; level: number; lines: string[] };

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const RULE = /^(-{3,}|\*{3,}|_{3,})$/;

function isTableRow(line: string) {
  return line.trim().startsWith("|");
}

function tableCells(row: string) {
  return row
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function stripInlineMarkdown(value: string) {
  return value
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .trim();
}

/** Splits markdown into sections at headings, ignoring "#" lines inside code fences. */
function splitSections(content: string): Section[] {
  const sections: Section[] = [{ level: 0, lines: [] }];
  let inFence = false;

  for (const line of content.replace(/^﻿/, "").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) inFence = !inFence;

    const heading = !inFence ? trimmed.match(HEADING) : null;
    if (heading) {
      sections.push({ heading: heading[2], level: heading[1].length, lines: [] });
    } else {
      sections[sections.length - 1].lines.push(line);
    }
  }

  return sections;
}

/** Removes the first markdown table outside code fences and returns its first data row as facts. */
function takeTable(lines: string[]) {
  let inFence = false;
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (trimmed.startsWith("```")) inFence = !inFence;
    if (inFence || !isTableRow(trimmed)) continue;

    let end = index;
    while (end < lines.length && isTableRow(lines[end])) end += 1;
    const rows = lines.slice(index, end);
    if (rows.length < 3) return { lines, facts: [] as ChallengeFact[] };

    const header = tableCells(rows[0]);
    const values = tableCells(rows[2]);
    const facts = header
      .map((label, cell) => ({ label: stripInlineMarkdown(label), value: stripInlineMarkdown(values[cell] ?? "") }))
      .filter((fact) => fact.label && fact.value && !/^challenge name$/i.test(fact.label));

    return { lines: [...lines.slice(0, index), ...lines.slice(end)], facts };
  }

  return { lines, facts: [] as ChallengeFact[] };
}

/** "- Artifact: output.flac" lines, when a block is nothing but those, become facts. */
function listAsFacts(lines: string[]) {
  const items = lines.map((line) => line.trim()).filter(Boolean);
  if (items.length === 0) return undefined;

  const facts: ChallengeFact[] = [];
  for (const item of items) {
    const match = item.match(/^[-*]\s+([^:]{1,30}):\s+(.+)$/);
    if (!match) return undefined;
    facts.push({ label: stripInlineMarkdown(match[1]), value: stripInlineMarkdown(match[2]) });
  }
  return facts;
}

function withoutRules(lines: string[]) {
  let inFence = false;
  return lines.filter((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) inFence = !inFence;
    return inFence || !RULE.test(trimmed);
  });
}

function trimBlankLines(lines: string[]) {
  let start = 0;
  let end = lines.length;
  while (start < end && !lines[start].trim()) start += 1;
  while (end > start && !lines[end - 1].trim()) end -= 1;
  return lines.slice(start, end);
}

/** A section holding only one fenced code block gives that block's text. */
function onlyCodeBlock(lines: string[]) {
  const content = trimBlankLines(lines);
  if (content.length < 2) return undefined;
  if (!content[0].trim().startsWith("```") || content[content.length - 1].trim() !== "```") return undefined;

  const inner = content.slice(1, -1);
  if (inner.some((line) => line.trim().startsWith("```"))) return undefined;
  const text = inner.join("\n").trim();
  return text || undefined;
}

function splitCategory(facts: ChallengeFact[]) {
  const topics: string[] = [];
  const result = facts.map((fact) => {
    if (!/^category$/i.test(fact.label)) return fact;
    const match = fact.value.match(/^([^(]+?)\s*\(([^)]+)\)\s*$/);
    if (!match) return fact;
    topics.push(...match[2].split(",").map((topic) => topic.trim()).filter(Boolean));
    return { ...fact, value: match[1] };
  });
  return { facts: result, topics };
}

export function parseChallengeWriteup(content: string): ParsedChallengeWriteup {
  const sections = splitSections(content);
  let facts: ChallengeFact[] = [];
  let brief: string | undefined;
  let flag: string | undefined;

  // An info table before the first heading.
  const preamble = takeTable(sections[0].lines);
  sections[0].lines = preamble.lines;
  facts = preamble.facts;

  const kept: Section[] = [];
  for (const section of sections) {
    if (section.heading && /^challenge information$/i.test(section.heading)) {
      const table = takeTable(withoutRules(section.lines));
      if (facts.length === 0) facts = table.facts;

      let lines = trimBlankLines(table.lines);
      const listFacts = listAsFacts(lines);
      if (listFacts) {
        facts = [...facts, ...listFacts];
        lines = [];
      }

      // A short first line with no punctuation is the challenge's own title ("USB capture").
      if (lines.length > 1 && lines[1].trim() && lines[0].trim().length < 40 && !/[.!?,:]$/.test(lines[0].trim())) {
        lines = lines.slice(1);
      }

      const text = lines.join("\n").trim();
      if (text && !/no longer have the challenge description/i.test(text)) brief = text;
      continue;
    }

    if (section.heading && /^flag$/i.test(section.heading)) {
      const value = onlyCodeBlock(withoutRules(section.lines));
      if (value) {
        flag = value;
        continue;
      }
    }

    kept.push(section);
  }

  // Writeups that use "#" for sections get every heading one level down, so the page title stays the only h1.
  const minLevel = Math.min(...kept.filter((section) => section.heading).map((section) => section.level));
  const shift = minLevel === 1 ? 1 : 0;

  const body = kept
    .flatMap((section) => {
      const lines = withoutRules(section.lines);
      if (!section.heading) return lines;
      return [`${"#".repeat(Math.min(section.level + shift, 6))} ${section.heading}`, ...lines];
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const split = splitCategory(facts);
  return { facts: split.facts, topics: split.topics, brief, flag, body };
}
