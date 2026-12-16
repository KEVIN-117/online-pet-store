import {
  calculateCartTotals,
  calculateCouponDiscount,
  generateCartSessionId,
  planCartMerge,
  validateCouponForCart,
} from './cart.domain';
import type { CouponRecord } from '../interfaces/cart-records.interface';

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

  describe('cupones (SRV-007)', () => {
    const now = new Date('2026-12-16T00:00:00Z');
    const baseCoupon: CouponRecord = {
      id: 1,
      code: 'BIENVENIDA10',
      type: 'percent',
      value: 10,
      minPurchase: 5000,
      maxUses: 100,
      usedCount: 5,
      active: true,
      startsAt: new Date('2026-12-01T00:00:00Z'),
      expiresAt: new Date('2026-12-31T23:59:59Z'),
    };

    it('C1: calcula descuento percent y fixed en centavos y recalcula envío sobre subtotal con descuento', () => {
      expect(validateCouponForCart(baseCoupon, 6000, now)).toBeNull();
      expect(calculateCouponDiscount(baseCoupon, 6000)).toBe(600);

      const fixedCoupon: CouponRecord = {
        ...baseCoupon,
        code: 'MENOS500',
        type: 'fixed',
        value: 500,
      };
      expect(calculateCouponDiscount(fixedCoupon, 5200)).toBe(500);
      // 5200 - 500 = 4700 (< 5000) -> envío 499, total 5199
      const totals = calculateCartTotals([{ unitPrice: 5200, quantity: 1 }], {
        discountCents: 500,
        shippingFlatRateCents: 499,
        shippingFreeThresholdCents: 5000,
      });
      expect(totals.discount).toBe(500);
      expect(totals.shipping).toBe(499);
      expect(totals.total).toBe(5199);
    });

    it('C2: rechaza cupón vencido, inactivo, aún no vigente o agotado', () => {
      expect(
        validateCouponForCart(
          { ...baseCoupon, expiresAt: new Date('2026-12-15T23:59:59Z') },
          6000,
          now,
        ),
      ).toMatch(/vencido/i);

      expect(
        validateCouponForCart({ ...baseCoupon, active: false }, 6000, now),
      ).toMatch(/inactivo|no válido/i);

      expect(
        validateCouponForCart(
          { ...baseCoupon, startsAt: new Date('2026-12-20T00:00:00Z') },
          6000,
          now,
        ),
      ).toMatch(/vigente/i);

      expect(
        validateCouponForCart(
          { ...baseCoupon, maxUses: 5, usedCount: 5 },
          6000,
          now,
        ),
      ).toMatch(/límite|usos/i);
    });

    it('C3: rechaza cuando el subtotal está por debajo de minPurchase o el carrito está vacío', () => {
      expect(validateCouponForCart(baseCoupon, 4999, now)).toMatch(/mínimo/i);
      expect(
        validateCouponForCart({ ...baseCoupon, minPurchase: 0 }, 0, now),
      ).toMatch(/vacío/i);
    });

    it('rechaza tipo de cupón desconocido y acota descuento fixed/percent al subtotal con envío 0', () => {
      expect(
        validateCouponForCart({ ...baseCoupon, type: 'invalid' }, 6000, now),
      ).toMatch(/no es válido/i);
      expect(
        calculateCouponDiscount({ ...baseCoupon, type: 'invalid' }, 6000),
      ).toBe(0);

      // fixed mayor que subtotal -> acotado a subtotal, envío 0, total 0
      const oversizedFixed: CouponRecord = {
        ...baseCoupon,
        type: 'fixed',
        value: 10000,
        minPurchase: 0,
      };
      const fixedDiscount = calculateCouponDiscount(oversizedFixed, 3000);
      expect(fixedDiscount).toBe(3000);
      const fixedTotals = calculateCartTotals(
        [{ unitPrice: 3000, quantity: 1 }],
        {
          discountCents: fixedDiscount,
          shippingFlatRateCents: 499,
          shippingFreeThresholdCents: 5000,
        },
      );
      expect(fixedTotals.shipping).toBe(0);
      expect(fixedTotals.total).toBe(0);

      // percent 100% -> acotado a subtotal, envío 0, total 0
      const fullPercent: CouponRecord = {
        ...baseCoupon,
        type: 'percent',
        value: 100,
        minPurchase: 0,
      };
      const pctDiscount = calculateCouponDiscount(fullPercent, 3000);
      expect(pctDiscount).toBe(3000);
      const pctTotals = calculateCartTotals(
        [{ unitPrice: 3000, quantity: 1 }],
        {
          discountCents: pctDiscount,
          shippingFlatRateCents: 499,
          shippingFreeThresholdCents: 5000,
        },
      );
      expect(pctTotals.shipping).toBe(0);
      expect(pctTotals.total).toBe(0);
    });
  });

  describe('fusión de carritos (SRV-008)', () => {
    it('C1, C2, C3: suma cantidades de la misma variante, acota al stock y omite inactivos o sin stock', () => {
      const plan = planCartMerge(
        [
          { id: 101, variantId: 10, quantity: 1 },
          { id: 102, variantId: 20, quantity: 3 },
        ],
        [
          // C1: 1 + 2 = 3 <= stock 5
          { variantId: 10, quantity: 2, stock: 5, productActive: true },
          // C2: 3 + 4 = 7 -> acotado a stock 5
          { variantId: 20, quantity: 4, stock: 5, productActive: true },
          // C3: variante nueva del invitado acotada a stock 2
          { variantId: 30, quantity: 4, stock: 2, productActive: true },
          // Omitidos: stock 0 o producto inactivo
          { variantId: 40, quantity: 1, stock: 0, productActive: true },
          { variantId: 50, quantity: 2, stock: 10, productActive: false },
        ],
      );

      expect(plan.toUpdate).toEqual([
        { itemId: 101, variantId: 10, quantity: 3 },
        { itemId: 102, variantId: 20, quantity: 5 },
      ]);
      expect(plan.toInsert).toEqual([{ variantId: 30, quantity: 2 }]);
    });
  });
});
