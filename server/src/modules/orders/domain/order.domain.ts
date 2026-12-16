import type {
  InsufficientStockItem,
  StockCheckCandidate,
} from '../interfaces/order-records.interface';

const MAX_IDEMPOTENCY_KEY_LENGTH = 128;

export function formatOrderNumber(orderId: number, createdAt: Date): string {
  const year = createdAt.getUTCFullYear();
  const padded = String(orderId).padStart(6, '0');
  return `PS-${year}-${padded}`;
}

export function findInsufficientStockItems(
  candidates: StockCheckCandidate[],
): InsufficientStockItem[] {
  const failures: InsufficientStockItem[] = [];

  for (const candidate of candidates) {
    const effectiveAvailable = candidate.productActive
      ? Math.max(0, candidate.available)
      : 0;

    if (effectiveAvailable < candidate.requested) {
      failures.push({
        variantId: candidate.variantId,
        sku: candidate.sku,
        productName: candidate.productName,
        requested: candidate.requested,
        available: effectiveAvailable,
      });
    }
  }

  return failures;
}

export function normalizeIdempotencyKey(
  raw: string | undefined,
): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_IDEMPOTENCY_KEY_LENGTH) {
    return null;
  }
  return trimmed;
}
