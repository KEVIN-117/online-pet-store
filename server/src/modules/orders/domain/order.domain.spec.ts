import {
  findInsufficientStockItems,
  formatOrderNumber,
  normalizeIdempotencyKey,
} from './order.domain';

describe('order.domain', () => {
  it('C3: formatea orderNumber como PS-YYYY-NNNNNN usando UTC year', () => {
    expect(formatOrderNumber(42, new Date('2026-12-16T03:00:00Z'))).toBe(
      'PS-2026-000042',
    );
    expect(formatOrderNumber(1234567, new Date('2027-01-01T00:00:00Z'))).toBe(
      'PS-2027-1234567',
    );
  });

  it('C4: detecta todos los ítems con stock insuficiente o producto inactivo nombrando el producto', () => {
    const failures = findInsufficientStockItems([
      {
        variantId: 10,
        sku: 'DOG-CROQ-3KG',
        productName: 'Croquetas Perro Adulto',
        productActive: true,
        requested: 3,
        available: 1,
      },
      {
        variantId: 11,
        sku: 'CAT-ARENA-5KG',
        productName: 'Arena Sanitaria',
        productActive: true,
        requested: 2,
        available: 5,
      },
      {
        variantId: 12,
        sku: 'TOY-INACTIVO',
        productName: 'Juguete Descontinuado',
        productActive: false,
        requested: 1,
        available: 10,
      },
    ]);

    expect(failures).toEqual([
      {
        variantId: 10,
        sku: 'DOG-CROQ-3KG',
        productName: 'Croquetas Perro Adulto',
        requested: 3,
        available: 1,
      },
      {
        variantId: 12,
        sku: 'TOY-INACTIVO',
        productName: 'Juguete Descontinuado',
        requested: 1,
        available: 0,
      },
    ]);
  });

  it('C6: valida Idempotency-Key (1-128 chars): ausente es null, presente inválido se reporta', () => {
    expect(normalizeIdempotencyKey(undefined)).toEqual({
      valid: true,
      key: null,
    });
    expect(normalizeIdempotencyKey('  order-req-123  ')).toEqual({
      valid: true,
      key: 'order-req-123',
    });
    expect(normalizeIdempotencyKey('a'.repeat(128))).toEqual({
      valid: true,
      key: 'a'.repeat(128),
    });
    for (const invalid of ['', '   ', 'a'.repeat(129)]) {
      const result = normalizeIdempotencyKey(invalid);
      expect(result.valid).toBe(false);
    }
  });
});
