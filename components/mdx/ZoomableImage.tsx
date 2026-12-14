import { cn } from "@/lib/utils";

type ZoomableImageProps = React.ImgHTMLAttributes<HTMLImageElement>;

/**
 * Images inside articles. Clicking one opens the viewer in MDXImageLightbox,
 * which wraps the article content.
 */
export function ZoomableImage({ alt = "", className, src, ...props }: ZoomableImageProps) {
  if (typeof src !== "string" || !src) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      src={src}
      alt={alt}
      loading={props.loading ?? "lazy"}
      decoding="async"
      className={cn("h-auto w-full rounded-md border border-border/60", className)}
    />
  );
}
