/** Media helpers shared by server and client landing components. */
export type Media = { src: string; poster?: string; title?: string; orientation?: "vertical" | "horizontal"; captions?: string };
/** Subtitles only from this website: a browser refuses them from elsewhere, and the spoken text stays under our control. */
export const captionsOf = (src: unknown): string | undefined => (typeof src === "string" && /^\/(?!\/)[^\s?#]+\.vtt$/.test(src) ? src : undefined);

/** https or a path on this site; anything else is never rendered. */
export const safeMedia = (src: unknown): src is string => typeof src === "string" && (/^https:\/\/[^\s]+$/.test(src) || /^\/(?!\/)[^\s]*$/.test(src));

/** YouTube / Vimeo addresses become privacy-friendly embeds; everything else plays as a file. */
export function embedOf(src: string): string | null {
  const yt = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/.exec(src);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&playsinline=1&rel=0`;
  const vimeo = /vimeo\.com\/(?:video\/)?(\d{5,})/.exec(src);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1`;
  return null;
}

