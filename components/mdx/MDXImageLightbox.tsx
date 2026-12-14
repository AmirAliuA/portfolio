"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react";

import { cn } from "@/lib/utils";

type ViewerImage = {
  src: string;
  alt: string;
};

const ZOOM_LEVELS = [1, 1.5, 2, 3, 4];
const CLICK_ZOOM = 2;
const DRAG_THRESHOLD = 6;
const SWIPE_DISTANCE = 60;

/** Next.js serves resized copies from /_next/image; the viewer shows the original file. */
function originalSource(img: HTMLImageElement) {
  const src = img.currentSrc || img.src;
  try {
    const url = new URL(src, window.location.href);
    if (url.pathname === "/_next/image") {
      const original = url.searchParams.get("url");
      if (original) return new URL(original, window.location.href).href;
    }
    return url.href;
  } catch {
    return src;
  }
}

function isViewable(img: HTMLImageElement) {
  return Boolean(img.currentSrc || img.src) && !img.closest("a[href]") && !img.closest("[data-no-lightbox]");
}

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));

const iconButton =
  "inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35";

const sideButton =
  "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/80 text-muted-foreground shadow-sm backdrop-blur transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-0 sm:inline-flex";

/**
 * Wraps article content: clicking any image in it opens a full screen viewer
 * that pages through every image in the article.
 */
export function MDXImageLightbox({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [images, setImages] = useState<ViewerImage[]>([]);
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => setIsMounted(true), []);

  const open = index !== null && images[index] !== undefined;

  return (
    <div
      ref={rootRef}
      className="[&_img]:cursor-zoom-in [&_a_img]:cursor-pointer"
      onClickCapture={(event) => {
        const target = event.target;
        if (!(target instanceof HTMLImageElement) || !isViewable(target)) return;

        const all = Array.from(rootRef.current?.querySelectorAll("img") ?? []).filter(isViewable);
        const position = all.indexOf(target);
        if (position === -1) return;

        event.preventDefault();
        event.stopPropagation();
        setImages(all.map((img) => ({ src: originalSource(img), alt: img.alt.trim() })));
        setIndex(position);
      }}
    >
      {children}
      {open && isMounted
        ? createPortal(
            <ImageViewer
              images={images}
              index={index}
              onIndexChange={setIndex}
              onClose={() => setIndex(null)}
            />,
            document.body
          )
        : null}
    </div>
  );
}

function ImageViewer({
  images,
  index,
  onIndexChange,
  onClose,
}: {
  images: ViewerImage[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const image = images[index];
  const count = images.length;
  const hasPrev = index > 0;
  const hasNext = index < count - 1;

  const dialogRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const pointerRef = useRef<{
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
    onImage: boolean;
  } | null>(null);

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [loaded, setLoaded] = useState(false);

  /** Keep the zoomed image covering the stage instead of sliding off screen. */
  const clampOffset = useCallback((x: number, y: number, nextScale: number) => {
    const img = imageRef.current;
    const stage = stageRef.current;
    if (!img || !stage) return { x, y };
    const limitX = Math.max(0, (img.offsetWidth * nextScale - stage.clientWidth) / 2);
    const limitY = Math.max(0, (img.offsetHeight * nextScale - stage.clientHeight) / 2);
    return { x: clamp(x, limitX), y: clamp(y, limitY) };
  }, []);

  /** Zoom so the point under (clientX, clientY) stays where it is. */
  const zoomTo = useCallback(
    (nextScale: number, clientX?: number, clientY?: number) => {
      const stage = stageRef.current;
      if (nextScale <= 1 || !stage) {
        setScale(1);
        setOffset({ x: 0, y: 0 });
        return;
      }
      const rect = stage.getBoundingClientRect();
      const qx = (clientX ?? rect.left + rect.width / 2) - (rect.left + rect.width / 2);
      const qy = (clientY ?? rect.top + rect.height / 2) - (rect.top + rect.height / 2);
      setOffset((current) => {
        const px = (qx - current.x) / scale;
        const py = (qy - current.y) / scale;
        return clampOffset(qx - px * nextScale, qy - py * nextScale, nextScale);
      });
      setScale(nextScale);
    },
    [clampOffset, scale]
  );

  const stepZoom = useCallback(
    (direction: 1 | -1, clientX?: number, clientY?: number) => {
      const next =
        direction === 1
          ? ZOOM_LEVELS.find((level) => level > scale + 0.01)
          : [...ZOOM_LEVELS].reverse().find((level) => level < scale - 0.01);
      if (next !== undefined) zoomTo(next, clientX, clientY);
    },
    [scale, zoomTo]
  );

  const go = useCallback(
    (direction: 1 | -1) => {
      const next = index + direction;
      if (next < 0 || next >= count) return;
      onIndexChange(next);
    },
    [count, index, onIndexChange]
  );

  // A new image starts unzoomed.
  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setLoaded(false);
  }, [index]);

  // Lock page scroll, move focus into the viewer and give it back on close.
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        go(1);
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        stepZoom(1);
      } else if (event.key === "-") {
        event.preventDefault();
        stepZoom(-1);
      } else if (event.key === "0") {
        event.preventDefault();
        zoomTo(1);
      } else if (event.key === "Tab") {
        // Keep keyboard focus inside the viewer.
        const focusable = Array.from(
          dialogRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]") ?? []
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [go, onClose, stepZoom, zoomTo]);

  if (!image) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={image.alt ? `Image: ${image.alt}` : "Image viewer"}
      className="fixed inset-0 z-[9999] flex flex-col bg-background/95 backdrop-blur-md animate-in fade-in-0 duration-200"
    >
      <div className="flex items-center justify-between gap-4 px-3 py-2 sm:px-5 sm:py-3">
        <p className="min-w-0 text-sm tabular-nums text-muted-foreground" aria-live="polite">
          {count > 1 ? `${index + 1} of ${count}` : ""}
        </p>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            className={iconButton}
            onClick={() => stepZoom(-1)}
            disabled={scale <= 1}
            aria-label="Zoom out"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="h-9 min-w-12 rounded-md px-1 text-xs tabular-nums text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => zoomTo(1)}
            aria-label="Reset zoom"
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            className={iconButton}
            onClick={() => stepZoom(1)}
            disabled={scale >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
            aria-label="Zoom in"
          >
            <Plus className="h-4 w-4" />
          </button>
          <a
            href={image.src}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(iconButton, "ml-1")}
            aria-label="Open the original image in a new tab"
            title="Open original"
          >
            <ArrowUpRight className="h-4 w-4" />
          </a>
          <button
            ref={closeRef}
            type="button"
            className={cn(iconButton, "ml-1")}
            onClick={onClose}
            aria-label="Close"
            title="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        className={cn(
          "relative flex min-h-0 flex-1 touch-none select-none items-center justify-center overflow-hidden px-3 py-2 sm:px-20",
          scale > 1 && (dragging ? "cursor-grabbing" : "cursor-grab")
        )}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          if ((event.target as HTMLElement).closest("button")) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          pointerRef.current = {
            x: event.clientX,
            y: event.clientY,
            startX: offset.x,
            startY: offset.y,
            moved: false,
            // Pointer capture retargets later events to the stage, so note this now.
            onImage: event.target === imageRef.current,
          };
        }}
        onPointerMove={(event) => {
          const pointer = pointerRef.current;
          if (!pointer) return;
          const dx = event.clientX - pointer.x;
          const dy = event.clientY - pointer.y;
          if (!pointer.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
          pointer.moved = true;
          if (scale > 1) {
            setDragging(true);
            setOffset(clampOffset(pointer.startX + dx, pointer.startY + dy, scale));
          }
        }}
        onPointerUp={(event) => {
          const pointer = pointerRef.current;
          pointerRef.current = null;
          setDragging(false);
          if (!pointer) return;

          const dx = event.clientX - pointer.x;
          const dy = event.clientY - pointer.y;

          if (pointer.moved) {
            // Swipe left or right to change image when not zoomed.
            if (scale === 1 && Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
              go(dx < 0 ? 1 : -1);
            }
            return;
          }

          if (!pointer.onImage) {
            if (scale === 1) onClose();
            return;
          }
          zoomTo(scale > 1 ? 1 : CLICK_ZOOM, event.clientX, event.clientY);
        }}
        onPointerCancel={() => {
          pointerRef.current = null;
          setDragging(false);
        }}
        onWheel={(event) => {
          if (Math.abs(event.deltaY) < 1) return;
          stepZoom(event.deltaY < 0 ? 1 : -1, event.clientX, event.clientY);
        }}
      >
        <button
          type="button"
          className={cn(sideButton, "left-5")}
          onClick={() => go(-1)}
          disabled={!hasPrev}
          aria-label="Previous image"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={image.src + index}
          ref={imageRef}
          src={image.src}
          alt={image.alt}
          draggable={false}
          onLoad={() => setLoaded(true)}
          className={cn(
            "max-h-full max-w-full rounded-md object-contain shadow-2xl shadow-black/30 animate-in fade-in-0 zoom-in-[0.98] duration-200",
            !dragging && "transition-transform duration-200 ease-out",
            scale > 1 ? "" : "cursor-zoom-in",
            !loaded && "opacity-0"
          )}
          style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})` }}
        />

        <button
          type="button"
          className={cn(sideButton, "right-5")}
          onClick={() => go(1)}
          disabled={!hasNext}
          aria-label="Next image"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="flex items-center gap-2 px-3 pb-4 pt-3 sm:px-5 sm:pb-6">
        <button
          type="button"
          className={cn(iconButton, "shrink-0 sm:hidden", count < 2 && "invisible")}
          onClick={() => go(-1)}
          disabled={!hasPrev}
          aria-label="Previous image"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <p className="mx-auto min-h-5 max-w-2xl flex-1 text-center text-sm text-muted-foreground">
          {image.alt}
        </p>
        <button
          type="button"
          className={cn(iconButton, "shrink-0 sm:hidden", count < 2 && "invisible")}
          onClick={() => go(1)}
          disabled={!hasNext}
          aria-label="Next image"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
