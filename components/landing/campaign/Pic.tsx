import { getImageProps } from "next/image";

/** A picture chosen in the Hub, in the size the screen needs. Files from other servers stay as they are. */
export function Pic({ src = "", alt, sizes, first, className }: { src?: string; alt: string; sizes: string; /** On the first screen: load before everything else. */ first?: boolean; className: string }) {
  const own = src.startsWith("/") && !src.startsWith("//") && /\.(jpe?g|png|webp|avif)$/i.test(src);
  const sized = own ? getImageProps({ src, alt, sizes, width: 1200, height: 1200 }).props : null;
  // eslint-disable-next-line @next/next/no-img-element -- the frame sets the proportions, so no width and height here
  return <img sizes={sized?.sizes} srcSet={sized?.srcSet} src={sized?.src ?? src} alt={alt} loading={first ? undefined : "lazy"} fetchPriority={first ? "high" : undefined} decoding={first ? undefined : "async"} className={className} />;
}
