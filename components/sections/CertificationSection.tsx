'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronDown, ExternalLink } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { BiCertification } from 'react-icons/bi';
import { FaBookOpen } from 'react-icons/fa';
import { SiCredly } from 'react-icons/si';
import { MDXImageLightbox } from '@/components/mdx/MDXImageLightbox';
import { trackEvent } from '@/lib/analytics';
import { createDateFormatter } from '@/lib/dates';

import {
  certifications,
  type Certification,
  type CertificationCategory,
  getCertificationCategory,
} from '@/data/certifications';

type CertificationFilter = 'all' | CertificationCategory;

type CertificationItem = Certification & {
  category: CertificationCategory;
  timestamp: number;
  year: string;
};

const filters: Array<{ label: string; value: CertificationFilter }> = [
  { label: 'All', value: 'all' },
  { label: 'CTF', value: 'ctf' },
  { label: 'Professional', value: 'professional' },
];

const dateFormatter = createDateFormatter({
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** createdAt is DD-MM-YYYY. */
function parseCertificationDate(date: string): number {
  const [day, month, year] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function formatCertificationDate(date: string): string {
  return dateFormatter.format(new Date(parseCertificationDate(date)));
}

function getCategoryLabel(category: CertificationCategory): string {
  return category === 'ctf' ? 'CTF' : 'Professional';
}

function getCategoryClassName(category: CertificationCategory): string {
  return category === 'ctf'
    ? 'border-foreground bg-foreground text-background'
    : 'border-border text-muted-foreground';
}

const detailLinkClass =
  'inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground';

function CertificationsSection({ missingFiles = [] }: { missingFiles?: string[] }) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [activeFilter, setActiveFilter] = useState<CertificationFilter>('all');

  const sortedCerts = useMemo<CertificationItem[]>(() => {
    // Leave out files the data points at that aren't actually in /public.
    const exists = (file?: string) => (file && !missingFiles.includes(file) ? file : undefined);

    return [...certifications]
      .map((certification) => {
        const timestamp = parseCertificationDate(certification.createdAt);

        return {
          ...certification,
          badgeImage: exists(certification.badgeImage),
          certificateOne: exists(certification.certificateOne),
          certificateTwo: exists(certification.certificateTwo),
          category: getCertificationCategory(certification),
          timestamp,
          year: new Date(timestamp).getUTCFullYear().toString(),
        };
      })
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [missingFiles]);

  const counts = useMemo(() => {
    const categoryCounts: Record<CertificationFilter, number> = {
      all: sortedCerts.length,
      ctf: 0,
      professional: 0,
    };

    sortedCerts.forEach((certification) => {
      categoryCounts[certification.category] += 1;
    });

    return categoryCounts;
  }, [sortedCerts]);

  const filteredCerts = useMemo(() => {
    if (activeFilter === 'all') return sortedCerts;
    return sortedCerts.filter((certification) => certification.category === activeFilter);
  }, [activeFilter, sortedCerts]);

  const groupedCerts = useMemo(() => {
    return filteredCerts.reduce<Array<{ year: string; items: CertificationItem[] }>>(
      (groups, certification) => {
        const existingGroup = groups.find((group) => group.year === certification.year);

        if (existingGroup) {
          existingGroup.items.push(certification);
        } else {
          groups.push({ year: certification.year, items: [certification] });
        }

        return groups;
      },
      []
    );
  }, [filteredCerts]);

  useEffect(() => {
    if (expandedId === null) return;
    if (!filteredCerts.some((certification) => certification.id === expandedId)) {
      setExpandedId(null);
    }
  }, [expandedId, filteredCerts]);

  const toggleExpand = (id: number) => {
    setExpandedId((currentId) => (currentId === id ? null : id));
  };

  return (
    <section className="mx-auto max-w-3xl">
      <div className="mb-8 grid grid-cols-3 overflow-hidden rounded-md border border-border/70 text-center">
        <div className="border-r border-border/70 px-3 py-3">
          <div className="tabular-nums text-lg font-medium text-foreground">{counts.all}</div>
          <div className="text-xs text-muted-foreground">Total</div>
        </div>
        <div className="border-r border-border/70 px-3 py-3">
          <div className="tabular-nums text-lg font-medium text-foreground">{counts.ctf}</div>
          <div className="text-xs text-muted-foreground">CTF</div>
        </div>
        <div className="px-3 py-3">
          <div className="tabular-nums text-lg font-medium text-foreground">{counts.professional}</div>
          <div className="text-xs text-muted-foreground">Professional</div>
        </div>
      </div>

      <div className="mb-7 flex flex-wrap gap-2 border-b border-border/60 pb-5">
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setActiveFilter(filter.value)}
            aria-pressed={activeFilter === filter.value}
            className={`rounded-md border px-4 py-1.5 text-sm transition ${
              activeFilter === filter.value
                ? 'border-foreground bg-foreground text-background'
                : 'border-border text-muted-foreground hover:bg-accent hover:text-accent-foreground'
            }`}
          >
            {filter.label} <span className="tabular-nums text-xs opacity-70">{counts[filter.value]}</span>
          </button>
        ))}
      </div>

      <MDXImageLightbox>
      <div className="space-y-10">
        {groupedCerts.map((group) => (
          <div key={group.year} className="grid gap-4 sm:grid-cols-[72px_1fr]">
            <div className="tabular-nums text-sm font-medium text-muted-foreground">{group.year}</div>

            <div className="divide-y divide-border/40 border-l border-border/60 pl-5">
              {group.items.map((certification, index) => {
                const isExpanded = expandedId === certification.id;

                return (
                  <motion.div
                    key={certification.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: index * 0.03 }}
                    className="relative"
                  >
                    <span className="absolute -left-[25px] top-6 h-2 w-2 border border-border bg-background" />

                    <div className="flex items-start justify-between gap-4 rounded-md px-2 py-5 text-left transition-colors hover:bg-muted/5 sm:-mx-2">
                      <button
                        type="button"
                        onClick={() => toggleExpand(certification.id)}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                        aria-expanded={isExpanded}
                        aria-controls={`certification-content-${certification.id}`}
                      >
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <h3 className="font-medium text-foreground">{certification.title}</h3>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none ${getCategoryClassName(
                              certification.category
                            )}`}
                          >
                            {getCategoryLabel(certification.category)}
                          </span>
                        </div>

                        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                          {certification.description}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {certification.badge.slice(0, 4).map((badge) => (
                            <span
                              key={badge}
                              className="rounded-sm bg-muted/40 px-1.5 py-0.5 text-[11px] text-muted-foreground"
                            >
                              {badge}
                            </span>
                          ))}
                          {certification.badge.length > 4 && (
                            <span className="px-1 tabular-nums text-[11px] text-muted-foreground/60">
                              +{certification.badge.length - 4}
                            </span>
                          )}
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-3">
                        <span className="hidden items-center gap-1.5 tabular-nums text-xs text-muted-foreground md:flex">
                          <Calendar className="h-3 w-3" />
                          {formatCertificationDate(certification.createdAt)}
                        </span>

                        <button
                          type="button"
                          onClick={() => toggleExpand(certification.id)}
                          className="rounded-md p-1 transition-colors hover:bg-muted"
                          aria-label={
                            isExpanded
                              ? 'Collapse certification details'
                              : 'Expand certification details'
                          }
                        >
                          <ChevronDown
                            className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          id={`certification-content-${certification.id}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: 'easeInOut' }}
                          className="overflow-hidden"
                        >
                          <div className="space-y-6 px-2 pb-6 pt-1">
                            {certification.badgeImage && (
                              // Click opens the full screen viewer from MDXImageLightbox.
                              <div className="inline-flex max-w-full rounded-md border border-border bg-muted/40 p-3">
                                <Image
                                  src={certification.badgeImage}
                                  alt={certification.title}
                                  width={0}
                                  height={0}
                                  sizes="(min-width: 768px) 560px, 90vw"
                                  unoptimized={certification.badgeImage.endsWith('.svg')}
                                  loading="eager"
                                  className="h-auto max-h-72 w-auto max-w-full rounded-sm"
                                />
                              </div>
                            )}

                            <p className="text-sm leading-relaxed text-muted-foreground">
                              {certification.description}
                            </p>

                            {/* The date sits in the row on larger screens. */}
                            <p className="flex items-center gap-1.5 tabular-nums text-xs text-muted-foreground md:hidden">
                              <Calendar className="h-3 w-3" />
                              {formatCertificationDate(certification.createdAt)}
                            </p>

                            {certification.skills.length > 0 && (
                              <div className="space-y-3">
                                <h4 className="text-sm font-medium text-foreground">Skills covered</h4>
                                <ul className="grid gap-2">
                                  {certification.skills.map((skill) => (
                                    <li
                                      key={skill}
                                      className="flex items-start gap-2 text-sm text-foreground/80"
                                    >
                                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/40" />
                                      {skill}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            <div className="space-y-3">
                              <h4 className="text-sm font-medium text-foreground">Areas</h4>
                              <div className="flex flex-wrap gap-2">
                                {certification.badge.map((badge) => (
                                  <span
                                    key={badge}
                                    className="rounded-sm bg-muted/50 px-2 py-1 text-xs text-muted-foreground"
                                  >
                                    {badge}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 pt-1">
                              {certification.href && (
                                <a
                                  href={certification.href}
                                  className={detailLinkClass}
                                  onClick={() =>
                                    trackEvent('certification_link_click', {
                                      source: 'details',
                                      type: 'writeup',
                                      certificationId: certification.id,
                                    })
                                  }
                                >
                                  <ExternalLink className="h-4 w-4" />
                                  Writeup
                                </a>
                              )}
                              {certification.course &&
                                (certification.showCourse ??
                                  certification.category === 'professional') && (
                                <a
                                  href={certification.course}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={detailLinkClass}
                                  onClick={() =>
                                    trackEvent('certification_link_click', {
                                      source: 'details',
                                      type: 'course',
                                      certificationId: certification.id,
                                    })
                                  }
                                >
                                  <FaBookOpen className="h-4 w-4" />
                                  Course
                                </a>
                              )}
                              {certification.credlyBadge && (
                                <a
                                  href={certification.credlyBadge}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={detailLinkClass}
                                  onClick={() =>
                                    trackEvent('certification_link_click', {
                                      source: 'details',
                                      type: 'credly',
                                      certificationId: certification.id,
                                    })
                                  }
                                >
                                  <SiCredly className="h-4 w-4" />
                                  Badge
                                </a>
                              )}
                              {certification.certificateOne && (
                                <a
                                  href={certification.certificateOne}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={detailLinkClass}
                                  onClick={() =>
                                    trackEvent('certification_link_click', {
                                      source: 'details',
                                      type: 'certificate',
                                      certificationId: certification.id,
                                    })
                                  }
                                >
                                  <BiCertification className="h-4 w-4" />
                                  Certificate
                                </a>
                              )}
                              {certification.certificateTwo && (
                                <a
                                  href={certification.certificateTwo}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={detailLinkClass}
                                  onClick={() =>
                                    trackEvent('certification_link_click', {
                                      source: 'details',
                                      type: 'certificate_secondary',
                                      certificationId: certification.id,
                                    })
                                  }
                                >
                                  <ExternalLink className="h-4 w-4" />
                                  Second certificate
                                </a>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      </MDXImageLightbox>

      {filteredCerts.length === 0 && (
        <div className="mt-6 rounded-lg border border-border bg-muted/25 p-5 text-center text-sm text-muted-foreground">
          No certifications matched this filter.
        </div>
      )}
    </section>
  );
}

export default CertificationsSection;
