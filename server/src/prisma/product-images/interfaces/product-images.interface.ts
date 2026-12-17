export type ImageViewPosition = 1 | 2;

export interface ProductImageManifestEntry {
  slug: string;
  position: ImageViewPosition;
  fileName: string;
  alt: string;
  prompt: string;
}

export interface ImageLimits {
  maxDimension: number;
  maxBytes: number;
}

export interface ImageCheckResult {
  fileName: string;
  valid: boolean;
  problems: string[];
}

export interface ImageVerificationReport {
  expected: number;
  missing: string[];
  unexpected: string[];
  invalid: ImageCheckResult[];
  ok: boolean;
}

export interface ImageConversionResult {
  fileName: string;
  source: string;
  quality: number;
  bytes: number;
}
