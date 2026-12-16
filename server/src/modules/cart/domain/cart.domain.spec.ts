import { calculateCartTotals, generateCartSessionId } from './cart.domain';

describe('cart.domain', () => {
  const shippingConfig = {
    discountCents: 0,
    shippingFlatRateCents: 499,
    shippingFreeThresholdCents: 5000,
  };

  it('C5: carrito vacío devuelve itemCount=0, subtotal=0, shipping=0 y total=0', () => {
    const totals = calculateCartTotals([], shippingConfig);

    expect(totals).toEqual({
      itemCount: 0,
      subtotal: 0,
      discount: 0,
      shipping: 0,
      freeShippingThreshold: 5000,
      total: 0,
    });
  });

  it('C4: subtotal de 4999 centavos cobra envío de 499 y total 5498', () => {
    const totals = calculateCartTotals(
      [{ unitPrice: 4999, quantity: 1 }],
      shippingConfig,
    );

    expect(totals).toEqual({
      itemCount: 1,
      subtotal: 4999,
      discount: 0,
      shipping: 499,
      freeShippingThreshold: 5000,
      total: 5498,
    });
  });

  it('C3: subtotal de 5000 centavos o más tiene envío 0', () => {
    const exact = calculateCartTotals(
      [{ unitPrice: 2500, quantity: 2 }],
      shippingConfig,
    );
    expect(exact.shipping).toBe(0);
    expect(exact.total).toBe(5000);
    expect(exact.itemCount).toBe(2);

    const above = calculateCartTotals(
      [
        { unitPrice: 3000, quantity: 1 },
        { unitPrice: 2500, quantity: 2 },
      ],
      shippingConfig,
    );
    expect(above.shipping).toBe(0);
    expect(above.subtotal).toBe(8000);
    expect(above.total).toBe(8000);
    expect(above.itemCount).toBe(3);
  });

  it('genera un sessionId opaco único con prefijo cs_', () => {
    const a = generateCartSessionId();
    const b = generateCartSessionId();
    expect(a).toMatch(/^cs_[a-f0-9]{32}$/);
    expect(b).toMatch(/^cs_[a-f0-9]{32}$/);
    expect(a).not.toBe(b);
  });
});
