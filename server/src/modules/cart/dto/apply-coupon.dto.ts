import { z } from 'zod';

export const applyCouponSchema = z
  .object({
    code: z
      .string({ invalid_type_error: 'Ingresa un código de cupón válido.' })
      .trim()
      .min(1, 'El código de cupón es obligatorio.')
      .max(50, 'El código de cupón no puede superar 50 caracteres.')
      .transform((value) => value.toUpperCase()),
  })
  .strip();

export type ApplyCouponDto = z.infer<typeof applyCouponSchema>;
