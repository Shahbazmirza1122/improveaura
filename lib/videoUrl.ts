/**
 * Product galleries store a flat list of URLs (images and, now, videos) in
 * one `gallery: string[]` field — no separate "type" per entry. These helpers
 * let every renderer (admin thumbnails, the storefront product page) tell a
 * video URL apart from an image URL and know how to embed/thumbnail it,
 * without changing the stored data shape.
 */

const DIRECT_VIDEO_EXTENSIONS = /\.(mp4|webm|ogg|ogv|mov|m4v)(\?.*)?$/i;

function getYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

function getVimeoId(url: string): string | null {
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}

export type VideoKind = "youtube" | "vimeo" | "direct" | null;

export function getVideoKind(url: string): VideoKind {
  if (!url) return null;
  if (getYouTubeId(url)) return "youtube";
  if (getVimeoId(url)) return "vimeo";
  if (DIRECT_VIDEO_EXTENSIONS.test(url)) return "direct";
  return null;
}

export function isVideoUrl(url: string): boolean {
  return getVideoKind(url) !== null;
}

/** An embeddable iframe `src` for YouTube/Vimeo links, or null for a direct video file (use <video> instead). */
export function getVideoEmbedUrl(url: string): string | null {
  const youTubeId = getYouTubeId(url);
  if (youTubeId) return `https://www.youtube.com/embed/${youTubeId}?autoplay=0`;
  const vimeoId = getVimeoId(url);
  if (vimeoId) return `https://player.vimeo.com/video/${vimeoId}`;
  return null;
}

/** A static preview image for a video gallery entry, where one is cheaply available without an API call. */
export function getVideoThumbnail(url: string): string | null {
  const youTubeId = getYouTubeId(url);
  if (youTubeId) return `https://img.youtube.com/vi/${youTubeId}/hqdefault.jpg`;
  return null;
}
