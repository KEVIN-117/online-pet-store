export function assertValidCentAmount(amount: number, fieldName: string): void {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new RangeError(
      `${fieldName} debe ser un entero no negativo en centavos`,
    );
  }
}

export function calculateDiscountPercent(
  price: number,
  previousPrice?: number | null,
): number {
  assertValidCentAmount(price, 'price');

  if (previousPrice === null || previousPrice === undefined) {
    return 0;
  }

  if (!Number.isInteger(previousPrice)) {
    throw new RangeError('previousPrice debe ser un entero en centavos');
  }

  if (previousPrice <= 0 || previousPrice <= price) {
    return 0;
  }

  return Math.round((1 - price / previousPrice) * 100);
}
