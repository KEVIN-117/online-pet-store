const ALLOWED_IMAGE_PROTOCOLS = new Set(["https:", "http:"]);

/**
 * Validates that an image URL is safe to pass to `next/image`:
 * allows root-relative paths (rejecting protocol-relative `//...`),
 * HTTPS URLs, and localhost/127.0.0.1 HTTP URLs.
 */
export function resolveSafeImageUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;

  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_IMAGE_PROTOCOLS.has(parsed.protocol)) return undefined;
    if (
      parsed.protocol === "http:" &&
      parsed.hostname !== "localhost" &&
      parsed.hostname !== "127.0.0.1"
    ) {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}
