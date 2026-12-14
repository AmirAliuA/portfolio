import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import SectionHeading from '@/components/sections/SectionHeading';
import { notFoundMetadata } from '@/lib/notFoundMetadata';

export const metadata: Metadata = notFoundMetadata;

const destinations = [
  { href: '/', title: 'Home', description: 'Experience, education and where to find me' },
  { href: '/research', title: 'Research', description: 'CVEs and vulnerability disclosures' },
  { href: '/ctf-writeups', title: 'CTF Writeups', description: 'How I solved each challenge' },
  { href: '/blog', title: 'Blog', description: 'Security research, builds and events' },
  { href: '/projects', title: 'Projects', description: 'Websites, tools and browser extensions' },
  { href: '/about', title: 'About', description: 'Who I am and the tools I use' },
];

export default function NotFound() {
  return (
    <div>
      <header>
        <p className="text-sm tabular-nums text-muted-foreground">404</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
          Page not found
        </h1>
        <p className="mt-4 text-base leading-relaxed text-foreground/80">
          This page doesn&apos;t exist or has moved.
        </p>
      </header>

      <section className="mt-10" aria-labelledby="not-found-links">
        <SectionHeading id="not-found-links">Go to</SectionHeading>
        <ul>
          {destinations.map((item) => (
            <li key={item.href} className="border-b border-border/60 last:border-b-0">
              <Link
                href={item.href}
                className="group flex items-center justify-between gap-4 py-3 text-sm"
              >
                <span className="min-w-0">
                  <span className="block font-medium text-foreground underline-offset-4 group-hover:underline group-hover:decoration-foreground/40">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-muted-foreground">{item.description}</span>
                </span>
                <ArrowUpRight
                  className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
