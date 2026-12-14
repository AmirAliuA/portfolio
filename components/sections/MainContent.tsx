"use client";

import Link from "next/link";
import { FaGithub, FaLinkedin, FaTwitter } from "react-icons/fa";
import { SiHackthebox, SiTryhackme } from "react-icons/si";
import { ResumeSheet } from "@/components/media/ResumeSheet";
import { trackEvent } from "@/lib/analytics";

import Experience from "./Experience";
import Education from "./Education";
import SectionHeading from "./SectionHeading";

type HomeMetric = {
  label: string;
  value: number;
  href: string;
};

interface MainContentProps {
  metrics: HomeMetric[];
}

const socials = [
  { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/amiraliu/", Icon: FaLinkedin },
  { id: "github", label: "GitHub", href: "https://github.com/amiraliuks", Icon: FaGithub },
  { id: "tryhackme", label: "TryHackMe", href: "https://tryhackme.com/p/amiraliu", Icon: SiTryhackme },
  { id: "hack_the_box", label: "Hack The Box", href: "https://app.hackthebox.com/users/830466", Icon: SiHackthebox },
  { id: "x", label: "X", href: "https://x.com/amiraliuks", Icon: FaTwitter },
];

export default function MainContent({ metrics }: MainContentProps) {
  const handleExternalClick = (target: string) => {
    trackEvent("external_link_click", {
      section: "home_hero",
      target,
    });
  };

  const handleInternalClick = (target: string) => {
    trackEvent("internal_navigation_click", {
      section: "home_hero",
      target,
    });
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Who is Amir Aliu?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Cybersecurity practitioner and vulnerability researcher based in Kosovo, focused on offensive security, reverse engineering, and web security.",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <div className="flex flex-col">
        {/* Intro */}
        <section aria-labelledby="home-title">
          <h1 id="home-title" className="text-3xl font-semibold tracking-tight">
            Amir Aliu
          </h1>

          <p className="mt-2 text-base text-muted-foreground">
            Cybersecurity practitioner and vulnerability researcher
          </p>

          <p className="mt-6 text-base leading-relaxed text-foreground/80">
            Based in Kosovo, focused on offensive security, reverse engineering and web
            security.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <ResumeSheet />

            <ul className="flex items-center gap-4" aria-label="Social profiles">
              {socials.map(({ id, label, href, Icon }) => (
                <li key={id}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${label} profile`}
                    className="block text-muted-foreground transition-colors hover:text-foreground"
                    onClick={() => handleExternalClick(id)}
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {metrics.length > 0 && (
            <ul
              aria-label="Snapshot"
              className="mt-8 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground"
            >
              {metrics.map((metric) => (
                <li
                  key={metric.label}
                  className="whitespace-nowrap"
                >
                  <Link
                    href={metric.href}
                    className="transition-colors hover:text-foreground"
                    onClick={() => handleInternalClick(metric.href)}
                  >
                    <span className="font-medium tabular-nums text-foreground">{metric.value}</span> {metric.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-16" aria-labelledby="home-experience">
          <SectionHeading id="home-experience">Experience</SectionHeading>
          <Experience />
        </section>

        <section className="mt-16" aria-labelledby="home-education">
          <SectionHeading id="home-education">Education</SectionHeading>
          <Education />
        </section>
      </div>
    </>
  );
}
