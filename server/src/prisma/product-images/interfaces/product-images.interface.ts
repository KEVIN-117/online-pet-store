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

export interface CategoryPromptTemplate {
  /** Qué tipo de objeto es, para dar contexto al modelo de imagen. */
  kind: string;
  /** Qué mostrar en el primer plano de la vista 2. */
  detail: string;
}
