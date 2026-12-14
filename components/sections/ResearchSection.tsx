import Link from "next/link";
import { ArrowUpRight, CheckCircle2, ChevronDown, Clock3 } from "lucide-react";

import {
  cves,
  researchCards,
  type CveEntry,
  type CveStatus,
} from "@/data/research";

import SectionHeading from "./SectionHeading";
import { createDateFormatter } from "@/lib/dates";

const researchDisplayOrder = [
  "/blog/breaking-into-my-own-camera",
  "/blog/camaleon-cms-cve",
];

function getResearchDisplayOrder(href?: string) {
  const index = href ? researchDisplayOrder.indexOf(href) : -1;
  return index === -1 ? researchDisplayOrder.length : index;
}

const isPublic = (status: CveStatus) => status === "Published" || status === "Disclosed";

function statusDotClassName(status: CveStatus) {
  if (isPublic(status)) return "bg-foreground";
  if (status === "Reserved") return "bg-amber-500";
  return "bg-muted-foreground/50";
}

const dateFormatter = createDateFormatter({
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatResearchDate(date: string) {
  return dateFormatter.format(new Date(`${date.slice(0, 10)}T00:00:00Z`));
}

type ProductGroup = {
  product: string;
  items: CveEntry[];
  vendorResponses: { label: string; href?: string }[];
  writeupHref?: string;
  exploitHref?: string;
};

function groupByProduct(entries: CveEntry[]): ProductGroup[] {
  const groups = new Map<string, ProductGroup>();

  for (const cve of entries) {
    const group = groups.get(cve.product) ?? {
      product: cve.product,
      items: [],
      vendorResponses: [],
    };

    group.items.push(cve);
    group.writeupHref ??= cve.writeupHref;
    group.exploitHref ??= cve.exploitHref;
    if (
      cve.vendorResponse &&
      !group.vendorResponses.some((response) => response.label === cve.vendorResponse)
    ) {
      group.vendorResponses.push({ label: cve.vendorResponse, href: cve.vendorResponseHref });
    }

    groups.set(cve.product, group);
  }

  return [...groups.values()].sort(
    (a, b) =>
      getResearchDisplayOrder(a.items[0]?.href) - getResearchDisplayOrder(b.items[0]?.href)
  );
}

function VendorResponse({ label, href }: { label: string; href?: string }) {
  const positive = label === "Fixed and credited" || label === "Acknowledged";
  const Icon = positive ? CheckCircle2 : Clock3;
  const className = `inline-flex items-center gap-1.5 ${
    positive ? "text-foreground" : "text-muted-foreground"
  }`;
  const content = (
    <>
      <Icon className="size-3.5" aria-hidden />
      {label}
    </>
  );

  if (!href) return <span className={className}>{content}</span>;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${className} underline-offset-4 hover:underline`}
    >
      {content}
    </a>
  );
}

function CveRow({ cve }: { cve: CveEntry }) {
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {cve.href ? (
          <Link
            href={cve.href}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {cve.id}
          </Link>
        ) : (
          <span className="font-medium text-foreground">{cve.id}</span>
        )}
        {cve.cvss && (
          <span className="text-muted-foreground">
            CVSS <span className="tabular-nums text-foreground">{cve.cvss}</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <span aria-hidden className={`size-1.5 rounded-full ${statusDotClassName(cve.status)}`} />
          {cve.status}
        </span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{cve.vulnerabilityType}</p>
    </li>
  );
}

export default function ResearchSection() {
  const publicCount = cves.filter((cve) => isPublic(cve.status)).length;
  const reservedCount = cves.filter((cve) => cve.status === "Reserved").length;
  const groups = groupByProduct(cves);
  const writeups = [...researchCards].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const stats = [
    { label: cves.length === 1 ? "finding" : "findings", value: cves.length },
    { label: "published", value: publicCount },
    { label: "reserved", value: reservedCount },
  ].filter((stat) => stat.value > 0);

  return (
    <div>
      <ul aria-label="Disclosure summary" className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
        {stats.map((stat) => (
          <li
            key={stat.label}
            className="whitespace-nowrap"
          >
            <span className="font-medium tabular-nums text-foreground">{stat.value}</span>{" "}
            {stat.label}
          </li>
        ))}
      </ul>

      <section className="mt-12" aria-labelledby="research-disclosures">
        <SectionHeading id="research-disclosures">Disclosures</SectionHeading>

        <div>
          {groups.map((group) => (
            <details key={group.product} className="group border-b border-border/60 last:border-b-0">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
                <div className="min-w-0">
                  <h3 className="text-sm font-medium text-foreground transition-colors underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
                    {group.product}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    {group.vendorResponses.map((response) => (
                      <VendorResponse key={response.label} {...response} />
                    ))}
                    {group.vendorResponses.length === 0 && !group.writeupHref && (
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <Clock3 className="size-3.5" aria-hidden />
                        Not public yet
                      </span>
                    )}
                    {group.writeupHref && (
                      <Link
                        href={group.writeupHref}
                        className="inline-flex items-center gap-1 text-foreground/80 transition-colors hover:text-foreground"
                      >
                        Blog post
                        <ArrowUpRight className="size-3" aria-hidden />
                      </Link>
                    )}
                    {group.exploitHref && (
                      <a
                        href={group.exploitHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-foreground/80 transition-colors hover:text-foreground"
                      >
                        Exploit-DB
                        <ArrowUpRight className="size-3" aria-hidden />
                      </a>
                    )}
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
                  <span className="tabular-nums">{group.items.length}</span>
                  <ChevronDown
                    className="size-4 transition-transform group-open:rotate-180"
                    aria-hidden
                  />
                  <span className="sr-only">
                    {group.items.length === 1 ? "finding" : "findings"}
                  </span>
                </span>
              </summary>

              <ul className="mb-3 divide-y divide-border/40 border-l border-border pl-4">
                {group.items.map((cve, index) => (
                  <CveRow key={`${cve.id}-${index}`} cve={cve} />
                ))}
              </ul>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-12" aria-labelledby="research-articles">
        <SectionHeading id="research-articles">Articles</SectionHeading>

        <ul>
          {writeups.map((item) => {
            const row = (
              <>
                <time
                  dateTime={item.date}
                  className="w-24 shrink-0 text-sm tabular-nums text-muted-foreground"
                >
                  {formatResearchDate(item.date)}
                </time>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-sm text-foreground ${
                      item.href ? "transition-colors underline-offset-4 group-hover:underline group-hover:decoration-foreground/40" : ""
                    }`}
                  >
                    {item.title}
                  </span>
                  <span className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
                    {item.href ? item.description : "Coming soon"}
                  </span>
                </span>
              </>
            );

            return (
              <li key={item.id} className="border-b border-border/60 last:border-b-0">
                {item.href ? (
                  <Link href={item.href} className="group flex items-baseline gap-4 py-3">
                    {row}
                  </Link>
                ) : (
                  <div className="flex items-baseline gap-4 py-3">{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
