import { calculateDiscountPercent } from './catalog.domain';

describe('calculateDiscountPercent', () => {
  it('calcula 15% para precio 5490 y precio anterior 6490', () => {
    expect(calculateDiscountPercent(5490, 6490)).toBe(15);
  });

  it('redondea al entero más cercano según round((1 - precio / precio_anterior) * 100)', () => {
    expect(calculateDiscountPercent(5000, 10000)).toBe(50);
    expect(calculateDiscountPercent(6667, 10000)).toBe(33);
  });

  it('retorna 0 cuando no hay precio anterior', () => {
    expect(calculateDiscountPercent(5490, null)).toBe(0);
    expect(calculateDiscountPercent(5490, undefined)).toBe(0);
  });

  it('retorna 0 cuando el precio anterior es menor o igual al precio actual o <= 0', () => {
    expect(calculateDiscountPercent(5490, 5490)).toBe(0);
    expect(calculateDiscountPercent(6490, 5490)).toBe(0);
    expect(calculateDiscountPercent(5490, 0)).toBe(0);
    expect(calculateDiscountPercent(5490, -100)).toBe(0);
  });

  it('lanza error si el precio es negativo o no es un entero en centavos', () => {
    expect(() => calculateDiscountPercent(-1, 1000)).toThrow();
    expect(() => calculateDiscountPercent(54.9, 6490)).toThrow();
    expect(() => calculateDiscountPercent(5490, 64.9)).toThrow();
  });
});
