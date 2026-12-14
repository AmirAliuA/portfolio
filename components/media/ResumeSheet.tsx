"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { MdOpenInFull } from "react-icons/md";
import { Download, ExternalLink } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
// Generated from the PDF by `npm run resume:preview`.
import resumePreview from "@/data/resume-pages.json";

const resumeHref = "/amir-aliu-resume.pdf";
const { pages } = resumePreview;

const actionClassName =
  "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function ResumeSheet() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          trackEvent("resume_sheet_open", { location: "home_hero" });
        }
      }}
    >
      <SheetTrigger asChild>
        <button
          type="button"
          className="group inline-flex cursor-pointer items-center gap-1.5 text-sm text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Resume
          <MdOpenInFull className="h-3 w-3 text-muted-foreground transition-colors group-hover:text-foreground" />
        </button>
      </SheetTrigger>

      {/* A bottom sheet on phones, a centred window from tablet width up. */}
      <SheetContent
        side="bottom"
        className="h-[92dvh] gap-0 overflow-hidden rounded-t-xl border p-0 shadow-2xl sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:h-[88vh] sm:w-[min(100vw-3rem,48rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:data-[state=open]:slide-in-from-bottom-4 sm:data-[state=closed]:slide-out-to-bottom-4 sm:data-[state=open]:fade-in-0 sm:data-[state=closed]:fade-out-0"
      >
        <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b pl-4 pr-12">
          <div className="flex min-w-0 items-baseline gap-2">
            <SheetTitle className="text-sm font-medium">Resume</SheetTitle>
            <span className="text-xs text-muted-foreground">
              {pages.length} {pages.length === 1 ? "page" : "pages"}
            </span>
          </div>
          <SheetDescription className="sr-only">
            Preview of Amir Aliu&apos;s resume, with links to open or download the PDF.
          </SheetDescription>

          <div className="flex items-center gap-1">
            <a
              href={resumeHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("resume_open_new_tab", { location: "resume_sheet" })}
              className={actionClassName}
            >
              <ExternalLink className="size-3.5" aria-hidden />
              Open PDF
            </a>
            <a
              href={resumeHref}
              download
              onClick={() => trackEvent("resume_download", { location: "resume_sheet" })}
              className={actionClassName}
            >
              <Download className="size-3.5" aria-hidden />
              Download
            </a>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/50">
          <ol className="mx-auto flex max-w-[44rem] flex-col gap-4 p-3 sm:gap-6 sm:p-6">
            {pages.map((page, index) => (
              <li key={page.src}>
                <Image
                  src={page.src}
                  width={page.width}
                  height={page.height}
                  alt={`Resume, page ${index + 1} of ${pages.length}`}
                  sizes="(min-width: 768px) 44rem, 100vw"
                  quality={82}
                  loading={index === 0 ? "eager" : "lazy"}
                  className="h-auto w-full rounded-[3px] bg-white shadow-sm ring-1 ring-black/10"
                />
              </li>
            ))}
          </ol>
          <p className="pb-6 text-center text-xs text-muted-foreground">
            Links in the resume work in the{" "}
            <a
              href={resumeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
            >
              PDF
            </a>
            .
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
